/**
 * The Google credentials on disk, in the secrets folder (config/env.ts `secretsDir`, the
 * workspace's .secrets/ by default), laid out like the video pipelines':
 *
 *   client_secret.json            the app's Google client, as Google Cloud Console downloads it
 *   channels/<channel id>.json    one connected channel's token (google-auth "authorized user"
 *                                 format), named by its YouTube channel id (UC…)
 *
 * Token files are written owner-only (0600, folder 0700) and replaced atomically. Nothing here is
 * ever sent to the browser. Server only.
 */
import 'server-only';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {secretsDir} from '@/config/env';
import {isRecord} from './validation';

/** A Google OAuth client's id and secret. */
export type GoogleClient = {clientId: string; clientSecret: string};

/** What a channel's token file holds. */
export type ChannelToken = {
  refreshToken: string;
  /** The scopes the grant has (it may be wider than read-only for an imported token). */
  grantedScope: string;
  /** The Google client the token was granted to. */
  client: GoogleClient;
  /** Connected in Studio ("device") or imported from a pipeline ("import"). */
  source: 'device' | 'import';
};

const tokenUri = 'https://oauth2.googleapis.com/token';

/** Reads a JSON object from the file, or null when it is missing or not a JSON object. */
function readJson(file: string) {
  if (!existsSync(file)) return null;
  try {
    const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
    return isRecord(data) ? data : null;
  } catch {
    return null;
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** The path of client_secret.json. */
export const clientSecretFile = () => path.join(secretsDir(), 'client_secret.json');

/**
 * The app's Google client from client_secret.json (Console's {"installed": …} or {"web": …}
 * download, or a flat {client_id, client_secret}); null when it is missing or incomplete.
 */
export function appClient(): GoogleClient | null {
  const data = readJson(clientSecretFile());
  if (!data) return null;
  const inner = [data.installed, data.web].find(isRecord) ?? data;
  const clientId = text(inner.client_id);
  const clientSecret = text(inner.client_secret);
  return clientId && clientSecret ? {clientId, clientSecret} : null;
}

/** A YouTube channel id that is safe as a file name. */
function tokenFile(youtubeChannelId: string) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(youtubeChannelId)) throw new Error('Bad channel id');
  return path.join(secretsDir(), 'channels', youtubeChannelId + '.json');
}

/** The channel's saved token, or null when its file is missing or unreadable. */
export function readChannelToken(youtubeChannelId: string): ChannelToken | null {
  const data = readJson(tokenFile(youtubeChannelId));
  if (!data) return null;
  const refreshToken = text(data.refresh_token);
  const clientId = text(data.client_id);
  const clientSecret = text(data.client_secret);
  if (!refreshToken || !clientId || !clientSecret) return null;
  const scopes = Array.isArray(data.scopes) ? data.scopes.map(text).join(' ') : text(data.scopes);
  return {
    refreshToken,
    grantedScope: scopes,
    client: {clientId, clientSecret},
    source: data.source === 'device' ? 'device' : 'import',
  };
}

/** Saves the channel's token (owner-only, replacing any earlier one in one step). */
export function writeChannelToken(youtubeChannelId: string, token: ChannelToken) {
  const file = tokenFile(youtubeChannelId);
  mkdirSync(path.dirname(file), {recursive: true, mode: 0o700});
  const body = {
    type: 'authorized_user',
    refresh_token: token.refreshToken,
    client_id: token.client.clientId,
    client_secret: token.client.clientSecret,
    token_uri: tokenUri,
    scopes: token.grantedScope.split(' ').filter(Boolean),
    source: token.source,
  };
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(body, null, 2) + '\n', {mode: 0o600});
  renameSync(temporary, file);
}

/** Deletes the channel's token file, if there is one. */
export function removeChannelToken(youtubeChannelId: string) {
  rmSync(tokenFile(youtubeChannelId), {force: true});
}
