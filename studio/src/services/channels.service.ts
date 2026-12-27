/**
 * Connected YouTube channels: the rows, their Google tokens, and access tokens. Each channel's
 * token lives in its own file, .secrets/channels/<YouTube channel id>.json (lib/secrets.ts); the
 * row keeps only the owner's settings. A channel's access is "full" (a grant with
 * the youtube scope: connected in the app, or a pipeline token imported as it is; only these
 * channels take uploads from Studio) or "read" (an older youtube.readonly grant; reconnect it for
 * full access). Every access token is requested for exactly the
 * channel's scope and refused if Google returns anything else.
 * Access tokens are kept in memory until shortly before they expire, and what YouTube said about a
 * channel is reused (`rememberRead`): fresh for a minute, then shown while a new read loads in the
 * background (up to half an hour), so pages don't wait on YouTube.
 * Disconnecting deletes the row, its planned videos and its token file; it never revokes the token
 * at Google, because Moments and the pipelines may share the same grant.
 */
import 'server-only';
import {asc, eq} from 'drizzle-orm';
import {db} from '@/db/client';
import {channels, plannedVideos} from '@/db/schema';
import {fail} from '@/lib/errors';
import {
  appClient,
  readChannelToken,
  removeChannelToken,
  writeChannelToken,
  type ChannelToken,
} from '@/lib/secrets';
import {REACTION_LOOKS} from '@/lib/reaction-looks';
import {isUuid, readInteger, readString} from '@/lib/validation';
import {refreshAccessToken, type GoogleClient} from './google/google-oauth';
import {fontNames, styleNames} from './media/styles-manifest';
import {fullScope, myChannel, readonlyScope, type YouTubeChannel} from './youtube/youtube';

/** A channel row (its token is in its own file). */
export type ChannelRow = typeof channels.$inferSelect;

/** How much a channel's grant allows. */
export type ChannelAccess = ChannelRow['access'];

/** The scope a channel's access tokens are requested for. */
const scopeFor = (access: ChannelAccess) => (access === 'full' ? fullScope : readonlyScope);

/**
 * The access a grant gives: full when it includes the youtube scope (so the channel can take
 * uploads), read when it only has youtube.readonly; anything else can't read channels and is
 * refused.
 */
export function accessOfGrant(grantedScope: string): ChannelAccess {
  const scopes = grantedScope.split(' ');
  if (scopes.includes(fullScope)) return 'full';
  if (scopes.includes(readonlyScope)) return 'read';
  fail('This Google access does not include YouTube.', 400);
}

const file = 'src/services/channels.service.ts';
const accessCache = new Map<string, {token: string; expiresAt: number}>();
/** How long a channel's YouTube read counts as fresh. */
const readTtl = 60_000;
/**
 * How long an older read is still shown while a fresh one loads in the background. Past this (a
 * Mac back from sleep, say) the page waits for YouTube instead of showing something that old.
 */
const readStaleLimit = 30 * 60_000;
/**
 * Recent YouTube reads per channel. Kept on globalThis because pages and API routes can be built
 * into separate bundles: an upload or reconnect from a route must clear what the pages reuse.
 */
const readCache = ((
  globalThis as {studioChannelReads?: Map<string, ChannelRead>}
).studioChannelReads ??= new Map());
type ChannelRead = {
  /** When the shown answer was read. */
  at: number;
  value: Promise<unknown>;
  /** A background refresh in flight, so visits don't start several. */
  refreshing?: Promise<unknown>;
};

/**
 * The channel's YouTube read, without waiting on YouTube whenever possible: an answer from the
 * last minute is reused as it is; an older one (up to half an hour) is returned at once while a
 * fresh read runs in the background and replaces it when it arrives. With no answer, or a very
 * old one, the visit waits for the read. A read that throws is dropped so the next visit tries
 * again; a background answer that `usable` rejects (YouTube unreachable) keeps the last good one.
 */
export function rememberRead<T>(
  id: string,
  read: () => Promise<T>,
  usable: (value: T) => boolean = () => true,
): Promise<T> {
  const cached = readCache.get(id);
  const age = cached ? Date.now() - cached.at : Infinity;
  if (cached && age < readTtl) return cached.value as Promise<T>;
  if (cached && age < readStaleLimit) {
    if (!cached.refreshing) {
      const refreshing = read();
      cached.refreshing = refreshing;
      refreshing
        .then(value => {
          if (readCache.get(id) !== cached) return;
          if (usable(value)) readCache.set(id, {at: Date.now(), value: refreshing});
          else cached.refreshing = undefined;
        })
        .catch(() => {
          if (readCache.get(id) === cached) cached.refreshing = undefined;
        });
    }
    return cached.value as Promise<T>;
  }
  const value = read();
  readCache.set(id, {at: Date.now(), value});
  value.catch(() => {
    if (readCache.get(id)?.value === value) readCache.delete(id);
  });
  return value;
}

/** Forgets the channel's cached YouTube read and access token (after a change to it). */
export function forgetChannelReads(id: string) {
  readCache.delete(id);
  accessCache.delete(id);
}

/** Every connected channel, oldest first. */
export function listChannelRows() {
  return db().select().from(channels).orderBy(asc(channels.createdAt));
}

/** One channel row, or a 404. */
export async function channelRow(id: unknown): Promise<ChannelRow> {
  if (!isUuid(id)) fail('Channel not found', 404);
  const [row] = await db().select().from(channels).where(eq(channels.id, id));
  if (!row) fail('Channel not found', 404);
  return row;
}

/**
 * A fresh access token for exactly the channel's scope. Google lists the scopes the access token
 * carries: anything other than the one asked for is refused.
 */
async function scopedAccess(refreshToken: string, access: ChannelAccess, client?: GoogleClient) {
  const scope = scopeFor(access);
  const fresh = await refreshAccessToken(refreshToken, scope, client);
  if (fresh.scope && fresh.scope.split(' ').some(granted => granted !== scope)) {
    console.warn(`[CHANNELS] Token refresh rejected - unexpected scope | file: ${file}`);
    fail('Google returned different access than expected. Reconnect the channel.', 403);
  }
  return fresh;
}

/** An access token for the channel, refreshed when it is about to expire. */
export async function accessToken(row: ChannelRow) {
  const cached = accessCache.get(row.id);
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const token = readChannelToken(row.youtubeChannelId);
  if (!token) {
    console.error(`[CHANNELS] Token read failed - file missing or invalid | file: ${file}`);
    fail(
      'This channel’s token file in .secrets/channels is missing or unreadable. Reconnect it.',
      409,
    );
  }
  const fresh = await scopedAccess(token.refreshToken, row.access, token.client);
  accessCache.set(row.id, {
    token: fresh.accessToken,
    expiresAt: Date.now() + fresh.expiresIn * 1000,
  });
  return fresh.accessToken;
}

/**
 * Saves a channel's grant: writes its token file and adds the row, or replaces the token of a
 * channel that is already connected (reconnecting). Checks first that the grant reads exactly one
 * channel; returns its details. A device grant is saved with the app's client, so the file works
 * on its own (the video pipelines read the same format).
 */
export async function saveConnection(input: {
  refreshToken: string;
  grantedScope: string;
  client?: GoogleClient;
  source: ChannelToken['source'];
}): Promise<YouTubeChannel> {
  if (!input.refreshToken) fail('Google did not grant offline access. Try connecting again.');
  const access = accessOfGrant(input.grantedScope);
  const client = input.client ?? appClient();
  if (!client) fail('Google is not configured: add .secrets/client_secret.json.', 503);
  const fresh = await scopedAccess(input.refreshToken, access, client);
  const channel = await myChannel(fresh.accessToken);
  const [existing] = await db()
    .select({id: channels.id})
    .from(channels)
    .where(eq(channels.youtubeChannelId, channel.id));
  const id = existing?.id ?? crypto.randomUUID();
  writeChannelToken(channel.id, {
    refreshToken: input.refreshToken,
    grantedScope: input.grantedScope,
    client,
    source: input.source,
  });
  if (existing) {
    await db().update(channels).set({access}).where(eq(channels.id, id));
  } else {
    await db().insert(channels).values({id, youtubeChannelId: channel.id, access});
  }
  forgetChannelReads(id);
  console.info(`[CHANNELS] Channel connection succeeded | file: ${file}`);
  return channel;
}

/**
 * Changes the channel's nickname, how many videos it should post a day, the content style its Shorts are
 * made in (an id from styles.json, or '' for none), the owner's notes for it and its own template
 * settings. A setting left out keeps its value.
 */
export async function updateChannel(
  id: unknown,
  input: {
    nickname: unknown;
    videosPerDay: unknown;
    contentStyle?: unknown;
    notes?: unknown;
    template?: unknown;
  },
) {
  const row = await channelRow(id);
  const nickname = readString(input.nickname, {
    message: 'Use a nickname of at most 60 characters.',
    max: 60,
  }).trim();
  const videosPerDay = readInteger(input.videosPerDay, {
    message: 'Choose how many videos the channel posts a day: 1 to 24.',
    min: 1,
    max: 24,
  });
  const contentStyle = input.contentStyle === undefined ? row.contentStyle : input.contentStyle;
  if (typeof contentStyle !== 'string') fail('Choose one of the content styles.');
  if (contentStyle && !(await styleNames()).some(style => style.id === contentStyle))
    fail('Choose one of the content styles.');
  const notes =
    input.notes === undefined
      ? row.notes
      : readString(input.notes, {
          message: 'Keep the notes to at most 4,000 characters.',
          max: 4000,
        }).trim();
  await db()
    .update(channels)
    .set({
      nickname,
      videosPerDay,
      contentStyle,
      notes,
      ...(await readTemplate(input.template, row)),
    })
    .where(eq(channels.id, row.id));
}

/** A px setting: null when left empty (the style's own value), else a whole number in range. */
function readPixels(value: unknown, message: string, max: number, min = 0) {
  if (value === undefined || value === null || value === '') return null;
  return readInteger(value, {message, min, max});
}

/**
 * The channel's template settings from the settings form, checked: a #RRGGBB colour, a font the
 * render kit has, px values that keep the clip on the screen, and a known reaction-line look. Left out: the saved ones stay.
 */
async function readTemplate(
  input: unknown,
  row: {
    highlightColor: string;
    captionFace: string;
    captionSize: number | null;
    captionLineHeight: number | null;
    clipTop: number | null;
    captionGap: number | null;
    commentLook: string;
  },
) {
  if (input === undefined)
    return {
      highlightColor: row.highlightColor,
      captionFace: row.captionFace,
      captionSize: row.captionSize,
      captionLineHeight: row.captionLineHeight,
      clipTop: row.clipTop,
      captionGap: row.captionGap,
      commentLook: row.commentLook,
    };
  if (typeof input !== 'object' || input === null) fail('Check the template settings.');
  const template = input as Record<string, unknown>;
  const highlightColor = readString(template.highlightColor ?? '', {
    message: 'Write the highlight colour as #RRGGBB, or leave it empty.',
    max: 7,
  })
    .trim()
    .toUpperCase();
  if (highlightColor && !/^#[0-9A-F]{6}$/.test(highlightColor))
    fail('Write the highlight colour as #RRGGBB, or leave it empty.');
  const captionFace = readString(template.captionFace ?? '', {
    message: 'Choose one of the fonts.',
    max: 80,
  });
  if (captionFace && !(await fontNames()).includes(captionFace)) fail('Choose one of the fonts.');
  const commentLook = template.commentLook ?? '';
  if (commentLook !== '' && !REACTION_LOOKS.some(look => look.id === commentLook))
    fail('Choose one of the reaction-line looks.');
  return {
    highlightColor,
    captionFace,
    commentLook: commentLook as string,
    captionSize: readPixels(template.captionSize, 'Set the headline size: 30 to 80.', 80, 30),
    captionLineHeight: readPixels(
      template.captionLineHeight,
      'Set the headline line height: 40 to 120 px.',
      120,
      40,
    ),
    clipTop: readPixels(template.clipTop, 'Set where the clip starts: 0 to 1400 px.', 1400),
    captionGap: readPixels(template.captionGap, 'Set the gap above the clip: 0 to 300 px.', 300),
  };
}

/** Removes the channel, its planned videos and its token file (the grant at Google is left alone). */
export async function disconnectChannel(id: unknown) {
  const row = await channelRow(id);
  await db().batch([
    db().delete(plannedVideos).where(eq(plannedVideos.channelId, row.id)),
    db().delete(channels).where(eq(channels.id, row.id)),
  ]);
  removeChannelToken(row.youtubeChannelId);
  forgetChannelReads(row.id);
  console.info(`[CHANNELS] Channel disconnect succeeded | file: ${file}`);
}
