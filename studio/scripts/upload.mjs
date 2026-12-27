/**
 * `pnpm upload [options] <file.mp4>...`: uploads delivered Library files to YouTube from the
 * terminal, through the app's own upload service (the same checks, records, bucket and Uploads
 * schedule as the Library's Upload button). Title, description (with the disclaimer), tags and the
 * channel come from each file's plan entry, as the upload window fills them in.
 *
 *   --channel <name>   the channel (name, @handle or id) instead of the plan entry's
 *   --at <time>        schedule the first file (local time, e.g. 2026-12-11T12:00); private until then
 *   --every <gap>      the gap between scheduled files, e.g. 2h or 90m (2h by default)
 *   --privacy <p>      private (default), unlisted or public, for files not scheduled
 *   --dry-run          show what would be uploaded, and when, without uploading
 *
 * Files go in the order given and stop at the first failure. Local use only: refuses to run with
 * NODE_ENV=production. Uses .env.local like the app.
 */
import path from 'node:path';
import {parseArgs} from 'node:util';
import {databaseUrl, migrateConfiguredDatabase, setting} from './database.mjs';
import {importFromSrc} from './bundle-src.mjs';
import {schedule, when} from './schedule.mjs';

if (process.env.NODE_ENV === 'production') throw new Error('upload is for local use.');

const {values, positionals} = parseArgs({
  allowPositionals: true,
  options: {
    channel: {type: 'string', default: ''},
    at: {type: 'string'},
    every: {type: 'string', default: '2h'},
    privacy: {type: 'string', default: 'private'},
    'dry-run': {type: 'boolean', default: false},
  },
});
if (!positionals.length) {
  console.error('Usage: pnpm upload [--channel NAME] [--at TIME] [--every 2h] [--dry-run] FILE...');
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

const {plannedUpload, uploadLibraryFile} = await importFromSrc(
  'upload',
  "export {plannedUpload, uploadLibraryFile} from './services/youtube-upload.service.ts';",
);

// Check every file first, so a bad one doesn't leave half a batch uploaded.
const plans = [];
for (const file of files) {
  try {
    plans.push(await plannedUpload(file, values.channel));
  } catch (error) {
    console.error(`${path.basename(file)}: ${error.message}`);
    process.exit(1);
  }
}
for (const [i, plan] of plans.entries()) {
  console.log(
    `${when(times[i]).padEnd(22)} ${plan.channel.name} · ${plan.name}\n${' '.repeat(23)}${plan.title}`,
  );
}
if (values['dry-run']) process.exit(0);

console.info = () => {}; // the service's [UPLOAD] log lines; this prints its own
for (const [i, file] of files.entries()) {
  try {
    const result = await uploadLibraryFile(file, {
      channel: values.channel,
      publishAt: times[i],
      privacy: values.privacy,
    });
    console.log(`✓ ${plans[i].name} → ${result.url}${times[i] ? ` (live ${when(times[i])})` : ''}`);
  } catch (error) {
    console.error(
      `✗ ${plans[i].name}: ${error.message}. Stopped; the files after it weren't sent.`,
    );
    process.exit(1);
  }
}
