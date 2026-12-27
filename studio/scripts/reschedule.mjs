/**
 * `pnpm reschedule --at <time> [--every <gap>] [--dry-run] <file.mp4>...`: moves the go-live time
 * of videos Studio uploaded that are still scheduled on YouTube, through the app's own service
 * (the same checks as the Library's Reschedule). The first file goes live at `--at` (local time,
 * e.g. 2026-12-15T12:30), each next one `--every` later (4h by default). A video already live is
 * refused. Files go in the order given and stop at the first failure. Local use only: refuses to
 * run with NODE_ENV=production. Uses .env.local like the app.
 */
import path from 'node:path';
import {parseArgs} from 'node:util';
import {databaseUrl, migrateConfiguredDatabase, setting} from './database.mjs';
import {importFromSrc} from './bundle-src.mjs';
import {schedule, when} from './schedule.mjs';

if (process.env.NODE_ENV === 'production') throw new Error('reschedule is for local use.');

const {values, positionals} = parseArgs({
  allowPositionals: true,
  options: {
    at: {type: 'string'},
    every: {type: 'string', default: '4h'},
    'dry-run': {type: 'boolean', default: false},
  },
});
if (!positionals.length || !values.at) {
  console.error('Usage: pnpm reschedule --at TIME [--every 4h] [--dry-run] FILE...');
  process.exit(2);
}

// pnpm runs scripts in studio/; file paths are relative to where the command was typed.
const here = process.env.INIT_CWD || process.cwd();
const files = positionals.map(file => path.resolve(here, file));
const times = schedule(files.length, values.at, values.every);

// The app reads its settings from process.env (config/env.ts); give it the same ones as `pnpm dev`.
for (const key of ['TOKEN_ENCRYPTION_KEY', 'STUDIO_WORKSPACE', 'STUDIO_SECRETS_DIR']) {
  process.env[key] ||= setting(key);
}
process.env.DATABASE_URL = databaseUrl();
await migrateConfiguredDatabase();

const {scheduledFile, rescheduleOnYouTube} = await importFromSrc(
  'reschedule',
  "export {scheduledFile, rescheduleOnYouTube} from './services/youtube-upload.service.ts';",
);

// Check every file first, so a bad one doesn't leave half a batch moved.
const videos = [];
for (const file of files) {
  try {
    videos.push(await scheduledFile(file));
  } catch (error) {
    console.error(`${path.basename(file)}: ${error.message}`);
    process.exit(1);
  }
}
for (const [i, video] of videos.entries()) {
  console.log(`${when(video.publishAt)} → ${when(times[i])}  ${video.name}`);
}
if (values['dry-run']) process.exit(0);

console.info = () => {}; // the service's [UPLOAD] log lines; this prints its own
for (const [i, video] of videos.entries()) {
  try {
    const result = await rescheduleOnYouTube(video.id, {publishAt: times[i]});
    console.log(`✓ ${video.name} → ${result.url} (live ${when(result.publishAt)})`);
  } catch (error) {
    console.error(`✗ ${video.name}: ${error.message}. Stopped; the files after it weren't moved.`);
    process.exit(1);
  }
}
