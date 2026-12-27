/**
 * YouTube Data API v3 over HTTPS: reads the signed-in channel and its latest uploads (privacy,
 * schedule, length and shape from the embed player's size), and uploads a new video (resumable
 * upload: one call with the details, one with the file), and moves a scheduled video's go-live
 * time (its status only, read first and sent back whole), and deletes a video (the service only
 * lets it delete one Studio uploaded that hasn't gone live). Nothing here changes anything else
 * about a video. A thin client: no database and no app rules. Errors carry an HTTP status and never
 * include tokens.
 */
import 'server-only';
import {fail} from '@/lib/errors';
import {isRecord, type JsonObject} from '@/lib/validation';

/** Read-only YouTube access (channels connected before full access was asked for). */
export const readonlyScope = 'https://www.googleapis.com/auth/youtube.readonly';
/** Full YouTube access: reads and uploads (channels connected in Studio, and pipeline tokens). */
export const fullScope = 'https://www.googleapis.com/auth/youtube';

const api = 'https://www.googleapis.com/youtube/v3/';
const uploadApi = 'https://www.googleapis.com/upload/youtube/v3/';

/** How many of the latest uploads are read (one page of the uploads playlist). */
export const maxUploads = 50;

/** A channel as YouTube describes it. */
export type YouTubeChannel = {
  id: string;
  title: string;
  handle: string;
  picture: string;
  uploadsPlaylistId: string;
  subscribers: number | null;
  videoCount: number;
};

/** A count YouTube sends as a string, or null when it leaves it out (hidden likes, comments off). */
function count(value: unknown) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** A video's lifetime views, likes and comments. */
function counts(statistics: JsonObject) {
  return {
    views: count(statistics.viewCount),
    likes: count(statistics.likeCount),
    comments: count(statistics.commentCount),
  };
}

/** One upload as YouTube describes it. */
export type YouTubeVideo = {
  id: string;
  title: string;
  thumbnail: string;
  privacy: 'public' | 'unlisted' | 'private';
  /** When a private video is set to go public (ISO), or null. */
  publishAt: string | null;
  /** When it was uploaded or published (ISO). */
  publishedAt: string;
  /** Its length in seconds, or null while YouTube is still processing it. */
  durationSeconds: number | null;
  /** Taller than wide (true), wider (false), or unknown (null). */
  vertical: boolean | null;
  /** Lifetime views, likes and comments; null when YouTube hides or has none for it. */
  views: number | null;
  likes: number | null;
  comments: number | null;
};

const record = (value: unknown): JsonObject => (isRecord(value) ? value : {});

/** GET an API path with the access token; 401 means the token no longer works. */
async function get(path: string, accessToken: string) {
  let response: Response;
  try {
    response = await fetch(api + path, {
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      headers: {Authorization: 'Bearer ' + accessToken},
    });
  } catch {
    fail('Could not reach YouTube. Please try again.', 502);
  }
  if (response.status === 401) fail('YouTube access for this channel ended. Reconnect it.', 401);
  if (response.status === 403) fail('YouTube refused the request (quota or permission).', 502);
  if (!response.ok) fail('YouTube could not answer. Please try again.', 502);
  return record(await response.json());
}

const thumbnail = (snippet: JsonObject, sizes: string[]) => {
  const pictures = record(snippet.thumbnails);
  for (const size of sizes) {
    const url = record(pictures[size]).url;
    if (typeof url === 'string') return url;
  }
  return '';
};

/** The channel the access token belongs to (it must be exactly one). */
export async function myChannel(accessToken: string): Promise<YouTubeChannel> {
  const data = await get('channels?part=snippet,contentDetails,statistics&mine=true', accessToken);
  const items = Array.isArray(data.items) ? data.items : [];
  if (items.length !== 1)
    fail('This Google account must have exactly one YouTube channel selected.');
  const channel = record(items[0]);
  const snippet = record(channel.snippet);
  const statistics = record(channel.statistics);
  const uploads = record(record(channel.contentDetails).relatedPlaylists).uploads;
  return {
    id: String(channel.id),
    title: String(snippet.title ?? ''),
    handle: typeof snippet.customUrl === 'string' ? snippet.customUrl : '',
    picture: thumbnail(snippet, ['medium', 'default']),
    uploadsPlaylistId: typeof uploads === 'string' ? uploads : '',
    subscribers: statistics.hiddenSubscriberCount ? null : Number(statistics.subscriberCount) || 0,
    videoCount: Number(statistics.videoCount) || 0,
  };
}

/**
 * An ISO 8601 duration ("PT1M5S", "P1DT2H") in seconds, or null when it isn't one. YouTube says
 * "P0D" while it is still processing a video: that is unknown too, not zero.
 */
export function durationSeconds(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value);
  if (!match || value === 'P' || value.endsWith('T')) return null;
  const [days, hours, minutes, seconds] = match.slice(1).map(part => Number(part ?? 0));
  const total = ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
  return total || null;
}

/**
 * Whether the video is vertical. The API has no aspect ratio, but the embed player it describes
 * (asked for at a fixed maximum size) takes the video's shape.
 */
function verticalOf(player: JsonObject): boolean | null {
  const width = Number(player.embedWidth);
  const height = Number(player.embedHeight);
  if (!width || !height) return null;
  return height > width;
}

function privacyOf(value: unknown): YouTubeVideo['privacy'] {
  return value === 'public' || value === 'unlisted' ? value : 'private';
}

/**
 * The latest uploads (up to 50, newest first), with privacy and schedule. Two calls: the uploads
 * playlist for the ids (it includes private and scheduled videos for the channel's own token),
 * then the videos themselves for their status.
 */
export async function latestUploads(
  accessToken: string,
  uploadsPlaylistId: string,
): Promise<YouTubeVideo[]> {
  if (!uploadsPlaylistId) return [];
  const playlist = await get(
    `playlistItems?part=contentDetails&maxResults=${maxUploads}&playlistId=${encodeURIComponent(uploadsPlaylistId)}`,
    accessToken,
  );
  const ids = (Array.isArray(playlist.items) ? playlist.items : [])
    .map(item => record(record(item).contentDetails).videoId)
    .filter((id): id is string => typeof id === 'string');
  if (!ids.length) return [];
  // One call for every part: the quota cost is per call, not per part.
  const data = await get(
    `videos?part=snippet,status,contentDetails,player,statistics&maxHeight=360&id=${ids.join(',')}`,
    accessToken,
  );
  return (Array.isArray(data.items) ? data.items : []).map(item => {
    const video = record(item);
    const snippet = record(video.snippet);
    const status = record(video.status);
    return {
      id: String(video.id),
      title: String(snippet.title ?? ''),
      thumbnail: thumbnail(snippet, ['medium', 'default']),
      privacy: privacyOf(status.privacyStatus),
      publishAt: typeof status.publishAt === 'string' ? status.publishAt : null,
      publishedAt: String(snippet.publishedAt ?? ''),
      durationSeconds: durationSeconds(record(video.contentDetails).duration),
      vertical: verticalOf(record(video.player)),
      ...counts(record(video.statistics)),
    };
  });
}

/** What a new upload is published with. */
export type UploadDetails = {
  title: string;
  description: string;
  tags: string[];
  /** YouTube's category id ("24" is Entertainment). */
  categoryId: string;
  privacy: 'private' | 'unlisted' | 'public';
  /** When a private upload goes public (ISO), or null. */
  publishAt: string | null;
};

/** The reason in a YouTube error body ("quotaExceeded", "uploadLimitExceeded", …), or ''. */
async function errorReason(response: Response) {
  const body = record(await response.json().catch(() => ({})));
  const errors = record(body.error).errors;
  const first = Array.isArray(errors) ? record(errors[0]) : {};
  return typeof first.reason === 'string' ? first.reason : '';
}

/** Turns a failed upload response into an AppError with a message the owner can act on. */
async function uploadFailure(response: Response): Promise<never> {
  if (response.status === 401) fail('YouTube access for this channel ended. Reconnect it.', 401);
  const reason = await errorReason(response);
  if (reason === 'quotaExceeded') fail('The YouTube upload quota for today is used up.', 429);
  if (reason === 'uploadLimitExceeded') fail('This channel hit YouTube’s daily upload limit.', 429);
  if (response.status === 400)
    fail('YouTube refused the title, description, tags or schedule.', 400);
  if (response.status === 403) fail('YouTube refused the upload (permission).', 403);
  fail('YouTube could not take the upload. Please try again.', 502);
}

/**
 * Uploads a new video and returns its id. A resumable upload: the first call sends the details and
 * gets an upload address; the second sends the file there in one piece.
 */
export async function uploadVideo(
  accessToken: string,
  video: {bytes: Uint8Array; contentType: string},
  details: UploadDetails,
): Promise<{id: string}> {
  const status: JsonObject = {
    privacyStatus: details.publishAt ? 'private' : details.privacy,
    selfDeclaredMadeForKids: false,
  };
  if (details.publishAt) status.publishAt = details.publishAt;
  let start: Response;
  try {
    start = await fetch(uploadApi + 'videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(30_000),
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(video.bytes.byteLength),
        'X-Upload-Content-Type': video.contentType,
      },
      body: JSON.stringify({
        snippet: {
          title: details.title,
          description: details.description,
          tags: details.tags,
          categoryId: details.categoryId,
        },
        status,
      }),
    });
  } catch {
    fail('Could not reach YouTube. Please try again.', 502);
  }
  if (!start.ok) return uploadFailure(start);
  const location = start.headers.get('location') ?? '';
  // The file goes only to Google's own upload address.
  if (!location.startsWith(uploadApi)) fail('YouTube did not start the upload. Try again.', 502);
  let sent: Response;
  try {
    sent = await fetch(location, {
      method: 'PUT',
      redirect: 'manual',
      // A big file on a slow line: allow up to an hour.
      signal: AbortSignal.timeout(60 * 60_000),
      headers: {Authorization: 'Bearer ' + accessToken, 'Content-Type': video.contentType},
      body: video.bytes as BodyInit,
    });
  } catch {
    fail('The upload to YouTube was cut off. Please try again.', 502);
  }
  if (!sent.ok) return uploadFailure(sent);
  const id = record(await sent.json().catch(() => ({}))).id;
  if (typeof id !== 'string' || !id)
    fail('YouTube did not return the new video. Check the channel.', 502);
  return {id};
}

/** A video's status as YouTube holds it (privacy, schedule, licence, made for kids, …), or null. */
export async function videoStatus(accessToken: string, id: string): Promise<JsonObject | null> {
  const items = (await get(`videos?part=status&id=${encodeURIComponent(id)}`, accessToken)).items;
  const first = Array.isArray(items) ? record(items[0]) : {};
  return first.id === id ? record(first.status) : null;
}

/**
 * Moves a scheduled (private) video's go-live time. Sends back the status it read, so nothing else
 * about the video (licence, embedding, made for kids) changes; only `publishAt` is new.
 */
export async function setPublishAt(
  accessToken: string,
  id: string,
  status: JsonObject,
  publishAt: string,
) {
  const kept: JsonObject = {};
  for (const key of [
    'privacyStatus',
    'license',
    'embeddable',
    'publicStatsViewable',
    'selfDeclaredMadeForKids',
    'containsSyntheticMedia',
  ])
    if (status[key] !== undefined) kept[key] = status[key];
  let response: Response;
  try {
    response = await fetch(api + 'videos?part=status', {
      method: 'PUT',
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify({id, status: {...kept, privacyStatus: 'private', publishAt}}),
    });
  } catch {
    fail('Could not reach YouTube. Please try again.', 502);
  }
  if (response.status === 401) fail('YouTube access for this channel ended. Reconnect it.', 401);
  if ((await errorReason(response.clone())) === 'quotaExceeded')
    fail('The YouTube quota for today is used up.', 429);
  if (response.status === 400) fail('YouTube refused the new time.', 400);
  if (response.status === 403) fail('YouTube refused the change (permission).', 403);
  if (!response.ok) fail('YouTube could not move the video. Please try again.', 502);
}

/** Deletes a video for good. YouTube answers 204; 404 means it is already gone. */
export async function deleteVideo(accessToken: string, id: string) {
  let response: Response;
  try {
    response = await fetch(api + `videos?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      headers: {Authorization: 'Bearer ' + accessToken},
    });
  } catch {
    fail('Could not reach YouTube. Please try again.', 502);
  }
  if (response.status === 401) fail('YouTube access for this channel ended. Reconnect it.', 401);
  if (response.status === 404) return;
  if ((await errorReason(response.clone())) === 'quotaExceeded')
    fail('The YouTube quota for today is used up.', 429);
  if (response.status === 403) fail('YouTube refused the delete (permission).', 403);
  if (!response.ok) fail('YouTube could not delete the video. Please try again.', 502);
}
