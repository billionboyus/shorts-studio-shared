/**
 * `pnpm delete-upload [--yes] <file.mp4>...`: deletes from YouTube, for good, videos Studio uploaded
 * that are still scheduled (private with a future go-live time), through the app's own service (the
 * same checks as the Library's Delete from YouTube). A video already live is refused. Without
 * `--yes` it only lists what would be deleted. The files stay in the Library, shown as not posted.
 * Local use only: refuses to run with NODE_ENV=production. Uses .env.local like the app.
 */
import path from 'node:path';
import {parseArgs} from 'node:util';
import {databaseUrl, migrateConfiguredDatabase, setting} from './database.mjs';
import {importFromSrc} from './bundle-src.mjs';
import {when} from './schedule.mjs';

if (process.env.NODE_ENV === 'production') throw new Error('delete-upload is for local use.');

const {values, positionals} = parseArgs({
  allowPositionals: true,
  options: {yes: {type: 'boolean', default: false}},
});
if (!positionals.length) {
  console.error('Usage: pnpm delete-upload [--yes] FILE...');
  process.exit(2);
}

// pnpm runs scripts in studio/; file paths are relative to where the command was typed.
const here = process.env.INIT_CWD || process.cwd();
const files = positionals.map(file => path.resolve(here, file));

// The app reads its settings from process.env (config/env.ts); give it the same ones as `pnpm dev`.
for (const key of ['TOKEN_ENCRYPTION_KEY', 'STUDIO_WORKSPACE', 'STUDIO_SECRETS_DIR']) {
  process.env[key] ||= setting(key);
}
process.env.DATABASE_URL = databaseUrl();
await migrateConfiguredDatabase();

const {scheduledFile, deleteFromYouTube} = await importFromSrc(
  'delete-upload',
  "export {scheduledFile, deleteFromYouTube} from './services/youtube-upload.service.ts';",
);

const videos = [];
for (const file of files) {
  try {
    videos.push(await scheduledFile(file));
  } catch (error) {
    console.error(`${path.basename(file)}: ${error.message}`);
    process.exit(1);
  }
}
for (const video of videos) {
  console.log(`${video.videoId}  (live ${when(video.publishAt)})  ${video.name}`);
}
if (!values.yes) {
  console.log('Nothing deleted. Deleting is permanent; run again with --yes to delete these.');
  process.exit(0);
}

console.info = () => {}; // the service's [UPLOAD] log lines; this prints its own
for (const video of videos) {
  try {
    await deleteFromYouTube(video.id);
    console.log(`✓ deleted ${video.videoId} (${video.name})`);
  } catch (error) {
    console.error(
      `✗ ${video.name}: ${error.message}. Stopped; the files after it weren't deleted.`,
    );
    process.exit(1);
  }
}
