/**
 * The local SQLite database for the scripts (dev, migrate, owner:set, the container): where it is
 * and how to bring it up to date. DATABASE_URL comes from the environment, or else .env.local,
 * or else the default file data/tracker.db. Migrations are drizzle/'s SQL files, applied with
 * Drizzle's migrator (each in a transaction, recorded in __drizzle_migrations).
 */
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {createClient} from '@libsql/client';
import {drizzle} from 'drizzle-orm/libsql';
import {migrate} from 'drizzle-orm/libsql/migrator';

export const defaultDatabaseUrl = 'file:./data/tracker.db';

/** A variable's value in .env-style text (KEY=value, optionally quoted), or '' when absent. */
export function envFileValue(text, name) {
  for (const line of text.split('\n')) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && match[1] === name) return match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return '';
}

/** A setting from the environment, else from .env.local; '' when neither has it. */
export function setting(name, env = process.env, file = path.resolve('.env.local')) {
  if (env[name]) return env[name];
  return existsSync(file) ? envFileValue(readFileSync(file, 'utf8'), name) : '';
}

/** The database URL (a file: URL), making the file's folder when needed. */
export function databaseUrl() {
  const url = setting('DATABASE_URL') || defaultDatabaseUrl;
  if (url.startsWith('file:')) {
    const file = url.slice('file:'.length);
    if (file !== ':memory:') mkdirSync(path.dirname(path.resolve(file)), {recursive: true});
  }
  return url;
}

/** Opens the database with foreign keys on and a write timeout. Close it with client.close(). */
export async function openDatabase(url = databaseUrl()) {
  const client = createClient({url});
  await client.execute('PRAGMA foreign_keys = ON');
  await client.execute('PRAGMA busy_timeout = 5000');
  return client;
}

/** Applies pending migrations from `folder` (default ./drizzle). */
export async function migrateDatabase(client, folder = path.resolve('drizzle')) {
  await client.execute('PRAGMA journal_mode = WAL');
  await migrate(drizzle({client}), {migrationsFolder: folder});
}

/** Opens the configured database, migrates it, and closes it. */
export async function migrateConfiguredDatabase() {
  const client = await openDatabase();
  try {
    await migrateDatabase(client);
  } finally {
    client.close();
  }
}
