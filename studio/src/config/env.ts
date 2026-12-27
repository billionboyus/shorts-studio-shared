/**
 * The app's settings: the only place in src/ where environment variables are read. Each getter
 * names one setting; `required` ones throw when it is missing. Server only.
 */
import 'server-only';
import os from 'node:os';
import path from 'node:path';

/** One raw setting, or '' when it is not set. */
function read(key: string) {
  return process.env[key] || '';
}

/** A setting the feature cannot work without. */
function required(key: string) {
  const value = read(key);
  if (!value) throw new Error(`${key} is not configured`);
  return value;
}

/**
 * The app's public origin (https://studio.example) when deployed behind a proxy. Writes must come
 * from it, and an https origin makes the session cookie Secure and __Host- prefixed.
 */
export const publicOrigin = () => read('PUBLIC_ORIGIN');

/** The SQLite database (a libsql URL); the local file data/tracker.db by default. */
export const databaseUrl = () => read('DATABASE_URL') || 'file:./data/tracker.db';

/** Base64 AES-256 key that encrypts pending device sign-ins (lib/crypto.ts). */
export const tokenEncryptionKey = () => required('TOKEN_ENCRYPTION_KEY');

/**
 * The workspace folder whose channel-shorts/ the Library and Previews read (the repository root,
 * one level above this app, by default).
 */
export const workspaceRoot = () =>
  path.resolve(read('STUDIO_WORKSPACE') || path.join(process.cwd(), '..'));

/**
 * The folder with the Google credentials (lib/secrets.ts): client_secret.json (the app's Google
 * client) and channels/<YouTube channel id>.json (each channel's token). The workspace's .secrets/
 * by default, like the video pipelines.
 */
export const secretsDir = () =>
  path.resolve(read('STUDIO_SECRETS_DIR') || path.join(workspaceRoot(), '.secrets'));

/** Where deleted videos go: the macOS Trash by default, so a delete can be undone in Finder. */
export const trashDir = () => read('STUDIO_TRASH_DIR') || path.join(os.homedir(), '.Trash');

/**
 * The classic (dark) Studio from the shortscontentcreator-codex repo. It is retired, so the sidebar
 * link shows only when STUDIO_CLASSIC_URL is set to its address.
 */
export const classicStudioUrl = () => {
  const value = read('STUDIO_CLASSIC_URL');
  return value === 'off' ? '' : value;
};

/** True in a production build (`pnpm start` / the container). */
export const isProduction = () => process.env.NODE_ENV === 'production';
