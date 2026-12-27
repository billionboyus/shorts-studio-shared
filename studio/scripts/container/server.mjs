/**
 * The container's entry point (bundled to container.mjs by package.mjs): checks the settings,
 * applies pending SQLite migrations, then runs the Next.js standalone server.
 */
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkSettings, containerConfig} from './config.mjs';
import {migrateDatabase, openDatabase} from '../database.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
checkSettings();
const config = containerConfig();

// Back up the database file before deploying a release with new migrations.
const database = await openDatabase();
try {
  await migrateDatabase(database, path.join(root, 'drizzle'));
} finally {
  database.close();
}

const app = spawn(process.execPath, [path.join(root, 'server.js')], {
  stdio: 'inherit',
  env: {...process.env, PORT: String(config.port), HOSTNAME: '0.0.0.0'},
});
console.log(`[STARTUP] Studio starting on port ${config.port}`);

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  setTimeout(() => process.exit(1), 25_000).unref();
  app.kill(signal);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
app.on('exit', code => process.exit(code ?? 0));
