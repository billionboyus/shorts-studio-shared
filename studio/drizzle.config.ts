/**
 * drizzle-kit settings. `pnpm db:generate` writes reviewed SQLite migrations from
 * src/db/schema.ts to drizzle/, which `pnpm dev`, `pnpm db:migrate`, `pnpm owner:set` and the
 * container apply (scripts/database.mjs).
 */
import {defineConfig} from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'sqlite',
});
