/**
 * Test harness (not a test: run-tests skips files starting with "_"). `loadServices` makes a fresh
 * SQLite database file with the real migrations, then bundles the given src/ exports against it
 * (scripts/bundle-src.mjs), the way the app runs them. `query` runs raw SQL on the same database.
 */
import {mkdtemp, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {migrateDatabase, openDatabase} from '../scripts/database.mjs';
import {importFromSrc} from '../scripts/bundle-src.mjs';

export async function loadServices(name, exportsLine) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tracker-test-'));
  const client = await openDatabase('file:' + path.join(dir, 'test.db'));
  await migrateDatabase(client, new URL('../drizzle/', import.meta.url).pathname);
  globalThis.__testDb = client;
  const services = await importFromSrc(
    `${name}-under-test`,
    "import {drizzle} from 'drizzle-orm/libsql';import * as schema from './db/schema.ts';" +
      "import {setDatabase} from './db/client.ts';" +
      'setDatabase(drizzle({client:globalThis.__testDb,schema}));' +
      exportsLine,
  );
  const query = async (sql, args = []) => (await client.execute({sql, args})).rows;
  return {query, services};
}

/**
 * A fresh secrets folder (STUDIO_SECRETS_DIR) holding the app's Google client as Google Cloud
 * Console downloads it (client id "app-client"); returns its path.
 */
export async function makeSecretsDir() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tracker-secrets-'));
  const installed = {client_id: 'app-client', client_secret: 'app-secret'};
  await writeFile(path.join(dir, 'client_secret.json'), JSON.stringify({installed}));
  process.env.STUDIO_SECRETS_DIR = dir;
  return dir;
}

/** Runs `work` and returns the AppError it throws (fails if it doesn't throw). */
export async function rejection(work) {
  try {
    await work();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the call to fail');
}
