/**
 * The Drizzle database client: SQLite through libsql (DATABASE_URL, default file:./data/tracker.db,
 * read in config/env.ts). Foreign keys and a write timeout are switched on for the connection.
 * Tests install their own database with setDatabase.
 */
import 'server-only';
import {createClient} from '@libsql/client';
import {drizzle, type LibSQLDatabase} from 'drizzle-orm/libsql';
import {databaseUrl} from '@/config/env';
import * as schema from './schema';

/** The app's database type. */
export type Database = LibSQLDatabase<typeof schema>;

let installed: Database | undefined;
let cached: {url: string; db: Database} | undefined;

/** Tests replace the database with their own. */
export function setDatabase(database: Database | undefined) {
  installed = database;
}

/** The app's database. */
export function db(): Database {
  if (installed) return installed;
  const url = databaseUrl();
  if (cached?.url !== url) {
    const client = createClient({url});
    // Statements on one local connection run in order, so these apply before any query.
    void client.execute('PRAGMA foreign_keys = ON');
    void client.execute('PRAGMA busy_timeout = 5000');
    cached = {url, db: drizzle({client, schema})};
  }
  return cached.db;
}
