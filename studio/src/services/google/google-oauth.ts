/**
 * Google OAuth over HTTPS for the app's Google client (.secrets/client_secret.json, type "TV and
 * Limited Input devices", shared with Moments): start and finish a device sign-in, and turn a refresh
 * token into a short-lived access token for one scope. A thin client: no database and no app
 * rules. Errors carry an HTTP status and never include tokens.
 *
 * There is deliberately no revoke here: the refresh tokens belong to clients Moments and the video
 * pipelines also use, and revoking one can end their access to the same channel.
 */
import 'server-only';
import {fail} from '@/lib/errors';
import {appClient, type GoogleClient} from '@/lib/secrets';
import {isRecord, type JsonObject} from '@/lib/validation';

const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const deviceEndpoint = 'https://oauth2.googleapis.com/device/code';

/** Google refused the client: a wrong or reset secret, or a client of the wrong type. */
const clientMessage =
  'Google did not accept the Google client. Check .secrets/client_secret.json (a “TV and Limited Input devices” client).';

/** Google's token answer. */
export type TokenAnswer = {
  accessToken: string;
  refreshToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
  /** The granted scopes, space-separated. */
  scope: string;
};

export type {GoogleClient};

/** The client to use: the given one (an imported token's own client), else the app's. */
function client(given?: GoogleClient) {
  const chosen = given ?? appClient();
  if (!chosen) fail('Google is not configured: add .secrets/client_secret.json.', 503);
  return {client_id: chosen.clientId, client_secret: chosen.clientSecret};
}

/** POSTs a form to Google and returns the status with the JSON body (Google reports errors as JSON). */
async function googleForm(url: string, body: Record<string, string>) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      body: new URLSearchParams(body),
    });
  } catch {
    fail('Could not reach Google. Please try again.', 502);
  }
  const data: unknown = await response.json().catch(() => ({}));
  return {status: response.status, data: isRecord(data) ? data : ({} as JsonObject)};
}

/** Only ever show a Google page; fall back to Google's documented device page. */
function verificationUrl(value: unknown) {
  try {
    const url = new URL(String(value));
    if (url.protocol === 'https:' && /(^|\.)google\.com$/.test(url.hostname)) return url.href;
  } catch {
    // Not a URL: use the documented page below.
  }
  return 'https://www.google.com/device';
}

function tokenAnswer(data: JsonObject): TokenAnswer {
  return {
    accessToken: String(data.access_token),
    refreshToken: typeof data.refresh_token === 'string' ? data.refresh_token : '',
    expiresIn: Number(data.expires_in) || 3600,
    scope: typeof data.scope === 'string' ? data.scope : '',
  };
}

/** Starts a device sign-in for `scope`: the code the owner types, the device code and the timing. */
export async function requestDeviceCode(scope: string) {
  const {client_id} = client();
  const {status, data} = await googleForm(deviceEndpoint, {client_id, scope});
  if (
    status === 200 &&
    typeof data.device_code === 'string' &&
    typeof data.user_code === 'string'
  ) {
    return {
      deviceCode: data.device_code,
      userCode: data.user_code,
      verificationUrl: verificationUrl(data.verification_url ?? data.verification_uri),
      expiresIn: Number(data.expires_in) || 1800,
      interval: Number(data.interval) || 5,
    };
  }
  if (String(data.error).includes('rate_limit'))
    fail('Google is limiting new connections right now. Wait a few minutes and try again.', 429);
  if (['invalid_client', 'unauthorized_client'].includes(String(data.error)))
    fail(clientMessage, 503);
  fail('Google could not start the connection. Please try again.', 502);
}

/** Asks Google once whether the owner confirmed the device code: the token, or Google's error code. */
export async function exchangeDeviceCode(
  deviceCode: string,
): Promise<{token: TokenAnswer} | {error: string}> {
  const {status, data} = await googleForm(tokenEndpoint, {
    ...client(),
    device_code: deviceCode,
    grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
  });
  if (status === 200 && typeof data.access_token === 'string') return {token: tokenAnswer(data)};
  return {error: String(data.error || 'unknown')};
}

/**
 * A fresh access token for `scope` from a refresh token, through the token's own client (an
 * imported token) or the app's. Asking for a narrower scope than the grant gives an access token
 * limited to it, so a token is only ever used for its channel's access (read or full). Throws 401 when the grant was revoked.
 */
export async function refreshAccessToken(
  refreshToken: string,
  scope: string,
  tokenClient?: GoogleClient,
) {
  const {status, data} = await googleForm(tokenEndpoint, {
    ...client(tokenClient),
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
    scope,
  });
  if (status === 200 && typeof data.access_token === 'string') return tokenAnswer(data);
  if (data.error === 'invalid_grant')
    fail('Google access for this channel ended. Reconnect it.', 401);
  if (['invalid_client', 'unauthorized_client'].includes(String(data.error)))
    fail(clientMessage, 503);
  if (data.error === 'invalid_scope')
    fail('This channel’s Google access does not include YouTube. Reconnect it.', 403);
  fail('Could not refresh Google access. Please try again.', 502);
}
