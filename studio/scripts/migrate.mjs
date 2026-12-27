/** `pnpm db:migrate`: applies pending migrations to the local SQLite database. */
import {migrateConfiguredDatabase} from './database.mjs';

await migrateConfiguredDatabase();
console.log('Database is up to date.');
