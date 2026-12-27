/**
 * `pnpm channels:import [token.json]`: connects a channel from a Google token file one of the
 * video pipelines already has (the workspace's .secrets/token.json when no file is given) (the google-auth "authorized user" format: refresh_token,
 * client_id, client_secret, scopes). It runs the app's own saveConnection: a grant that includes
 * youtube.readonly is used read-only; a full youtube grant is kept as full access (Google can't
 * narrow it), so uploads can be approved from Studio later. The token and its client are saved
 * to .secrets/channels/<channel id>.json. The given file is not changed, and the pipeline keeps
 * working.
 *
 * Local use only: refuses to run with NODE_ENV=production. Uses .env.local like the app.
 */
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {databaseUrl, migrateConfiguredDatabase, setting} from './database.mjs';
import {importFromSrc} from './bundle-src.mjs';

if (process.env.NODE_ENV === 'production') throw new Error('channels:import is for local use.');
const secrets = path.resolve(
  setting('STUDIO_SECRETS_DIR') || path.join(setting('STUDIO_WORKSPACE') || '..', '.secrets'),
);
const file = process.argv[2] || path.join(secrets, 'token.json');

const token = JSON.parse(readFileSync(file, 'utf8'));
for (const key of ['refresh_token', 'client_id', 'client_secret']) {
  if (typeof token[key] !== 'string' || !token[key]) throw new Error(`The file has no ${key}.`);
}

// The app reads its settings from process.env (config/env.ts); give it the same ones as `pnpm dev`.
for (const key of ['TOKEN_ENCRYPTION_KEY', 'STUDIO_WORKSPACE', 'STUDIO_SECRETS_DIR']) {
  process.env[key] ||= setting(key);
}
process.env.DATABASE_URL = databaseUrl();
await migrateConfiguredDatabase();

const {saveConnection, accessOfGrant, writeChannelManifest} = await importFromSrc(
  'import-channel-token',
  "export {saveConnection, accessOfGrant} from './services/channels.service.ts';" +
    "export {writeChannelManifest} from './services/channel-manifest.service.ts';",
);
const grantedScope = Array.isArray(token.scopes)
  ? token.scopes.join(' ')
  : String(token.scopes ?? '');
const channel = await saveConnection({
  refreshToken: token.refresh_token,
  grantedScope,
  client: {clientId: token.client_id, clientSecret: token.client_secret},
  source: 'import',
});
await writeChannelManifest();
const access = accessOfGrant(grantedScope) === 'full' ? 'full access' : 'read-only';
console.log(`Connected ${channel.title} (${access}).`);
