/**
 * `pnpm dev`: applies pending database migrations (as `pnpm start` does in production), then runs
 * `next dev` on port 5174.
 */
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {migrateConfiguredDatabase} from './database.mjs';

// A failed migration stops here, before the app runs against a half-updated schema.
await migrateConfiguredDatabase();

const nextCli = createRequire(import.meta.url).resolve('next/dist/bin/next');
const next = spawn(process.execPath, [nextCli, 'dev', '--port', '5174', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => next.kill(signal));
next.on('exit', code => process.exit(code ?? 0));
