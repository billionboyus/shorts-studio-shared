/**
 * What each channel has on YouTube, fetched live (never stored): its details and latest uploads,
 * sorted into scheduled, published and private, and whether it has a video lined up for its
 * posting rhythm, whether each video is a Short, and how many go out per day. A channel YouTube
 * can't answer for is reported as unavailable instead of
 * failing the whole page. Lookups are cached per request, and each channel's YouTube read for a
 * minute (in memory only).
 */
import 'server-only';
import {cache} from 'react';
import {errorStatus} from '@/lib/errors';
import {localDay} from '@/lib/format';
import type {
  ChannelHealth,
  ChannelSummary,
  DayCount,
  RecentUploadSummary,
  UpcomingUpload,
  UploadActivity,
  VideoFormat,
  VideoSummary,
} from '@/types';
import {
  accessToken,
  channelRow,
  listChannelRows,
  rememberRead,
  type ChannelRow,
} from './channels.service';
import {
  latestUploads,
  maxUploads,
  myChannel,
  type YouTubeChannel,
  type YouTubeVideo,
} from './youtube/youtube';

const day = 24 * 60 * 60 * 1000;
const file = 'src/services/uploads.service.ts';

/** A channel's live state: its YouTube details and uploads, or why they could not be read. */
export type ChannelSnapshot = {
  row: ChannelRow;
  youtube: {channel: YouTubeChannel; videos: VideoSummary[]} | null;
  problem: string;
};

/** YouTube's longest Short, in seconds. */
const shortLimit = 180;
/** How many days back (today included) and ahead the activity covers. */
const activityDays = 7;

/**
 * Whether an upload is a Short: vertical and at most 3 minutes. When the shape is unknown, only
 * videos of a minute or less count (Shorts' limit before 2024). While YouTube is still processing
 * a video it has no length (and its player is a 16:9 placeholder), so its format isn't known yet.
 */
export function formatOf(video: Pick<YouTubeVideo, 'durationSeconds' | 'vertical'>): VideoFormat {
  const {durationSeconds: length, vertical} = video;
  if (length === null) return 'processing';
  if (vertical === true) return length <= shortLimit ? 'short' : 'long';
  if (vertical === null) return length <= 60 ? 'short' : 'long';
  return 'long';
}

/** An upload as the app shows it. */
export function videoSummary(video: YouTubeVideo, now = Date.now()): VideoSummary {
  const scheduled =
    video.privacy === 'private' && !!video.publishAt && Date.parse(video.publishAt) > now;
  const state = scheduled
    ? 'scheduled'
    : video.privacy === 'public'
      ? 'published'
      : video.privacy === 'unlisted'
        ? 'unlisted'
        : 'private';
  return {
    id: video.id,
    title: video.title,
    thumbnail: video.thumbnail,
    state,
    time: scheduled ? video.publishAt! : video.publishedAt,
    url: `https://www.youtube.com/watch?v=${video.id}`,
    format: formatOf(video),
    duration: video.durationSeconds,
    views: video.views,
    likes: video.likes,
    comments: video.comments,
  };
}

/**
 * Reads one channel from YouTube (fresh for a minute, then shown while a new read loads in the
 * background; the row itself is always fresh).
 */
const snapshotOf = cache(async (id: string): Promise<ChannelSnapshot> => {
  const row = await channelRow(id);
  const read = await rememberRead(
    row.id,
    () => readYouTube(row),
    fresh => fresh.youtube !== null,
  );
  return {row, ...read};
});

/** What YouTube says about the channel, or why it could not be read. */
async function readYouTube(row: ChannelRow): Promise<Omit<ChannelSnapshot, 'row'>> {
  try {
    const token = await accessToken(row);
    const channel = await myChannel(token);
    if (channel.id !== row.youtubeChannelId) {
      return {youtube: null, problem: 'This access now belongs to another channel. Reconnect it.'};
    }
    const now = Date.now();
    const videos = (await latestUploads(token, channel.uploadsPlaylistId)).map(video =>
      videoSummary(video, now),
    );
    return {youtube: {channel, videos}, problem: ''};
  } catch (error) {
    if (!errorStatus(error)) throw error;
    console.warn(`[YOUTUBE] Channel read failed - ${errorStatus(error)} | file: ${file}`);
    return {youtube: null, problem: (error as Error).message};
  }
}

/** Every connected channel's live state. */
export const allSnapshots = cache(async () => {
  const rows = await listChannelRows();
  return Promise.all(rows.map(row => snapshotOf(row.id)));
});

/** One channel's live state (404 when it isn't connected). */
export function snapshot(id: unknown) {
  return snapshotOf(typeof id === 'string' ? id : '');
}

const byTime = (a: VideoSummary, b: VideoSummary) => Date.parse(a.time) - Date.parse(b.time);

/** The uploads in each group: scheduled soonest first, the others newest first. */
export function groupVideos(videos: VideoSummary[]) {
  const of = (state: VideoSummary['state']) => videos.filter(video => video.state === state);
  return {
    scheduled: of('scheduled').sort(byTime),
    published: of('published').sort((a, b) => byTime(b, a)),
    privateVideos: [...of('private'), ...of('unlisted')].sort((a, b) => byTime(b, a)),
  };
}

/**
 * The latest public uploads, newest first, for the Analytics page. Views per day count from when
 * each went public (at least one day, so a video an hour old isn't blown up), which makes new and
 * older uploads comparable; `share` sizes each row's bar against the most viewed one.
 */
export function recentUploads(
  videos: VideoSummary[],
  limit = 15,
  now = Date.now(),
): RecentUploadSummary[] {
  const latest = groupVideos(videos).published.slice(0, limit);
  const most = Math.max(0, ...latest.map(video => video.views ?? 0));
  return latest.map(video => {
    const days = Math.max(1, (now - Date.parse(video.time)) / day);
    return {
      ...video,
      viewsPerDay: video.views === null ? null : video.views / days,
      share: most && video.views ? video.views / most : 0,
    };
  });
}

/**
 * Whether the channel has a video lined up. Its latest public or scheduled moment plus its
 * rhythm (`videosPerDay` a day, so one every 1/videosPerDay days) is when the next video is due;
 * when that is less than a day away, the channel needs an upload: a channel is on track only while
 * a full day of videos is lined up.
 */
export function channelHealth(
  videos: VideoSummary[],
  videosPerDay: number,
  now = Date.now(),
): ChannelHealth {
  const {scheduled, published} = groupVideos(videos);
  const covered = [...scheduled, ...published].map(video => Date.parse(video.time));
  const latest = covered.length ? Math.max(...covered) : null;
  const nextDue = latest === null ? null : latest + day / Math.max(1, videosPerDay);
  return {
    state: nextDue !== null && nextDue - now > day ? 'on-track' : 'needs-upload',
    nextDue: nextDue === null ? null : new Date(nextDue).toISOString(),
    nextScheduled: scheduled[0] ?? null,
    scheduledCount: scheduled.length,
    lastPublished: published[0] ?? null,
  };
}

/** The local day `offset` days from `now`'s day. */
function dayFrom(now: number, offset: number) {
  const date = new Date(now);
  return localDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset));
}

/**
 * What a channel puts out per day: the videos that went public on each of the last 7 days (today
 * included) and those scheduled for the next 7, by format (a video still processing counts as
 * long-form until YouTube knows its shape). The rate counts published videos only.
 * When all `maxUploads` read uploads are newer than the week, older ones were not read and the
 * past counts are a lower bound.
 */
export function uploadActivity(videos: VideoSummary[], now = Date.now()): UploadActivity {
  const days: DayCount[] = Array.from({length: activityDays * 2}, (_, index) => {
    const offset = index - (activityDays - 1);
    return {day: dayFrom(now, offset), shorts: 0, long: 0, upcoming: offset > 0};
  });
  const byDay = new Map(days.map(entry => [entry.day, entry]));
  let shorts = 0;
  let long = 0;
  for (const video of videos) {
    if (video.state !== 'published' && video.state !== 'scheduled') continue;
    const entry = byDay.get(localDay(video.time));
    if (!entry) continue;
    entry[video.format === 'short' ? 'shorts' : 'long'] += 1;
    if (video.state !== 'published') continue;
    if (video.format === 'short') shorts += 1;
    else long += 1;
  }
  const weekStart = Date.parse(days[0].day + 'T00:00:00');
  const oldest = Math.min(...videos.map(video => Date.parse(video.time)));
  return {
    perDay: (shorts + long) / activityDays,
    shorts,
    long,
    days,
    partial: videos.length >= maxUploads && oldest > weekStart,
  };
}

/** Every channel's activity added together (null when no channel could be read). */
export function combinedActivity(activities: (UploadActivity | null)[]): UploadActivity | null {
  const known = activities.filter((activity): activity is UploadActivity => !!activity);
  if (!known.length) return null;
  return {
    perDay: known.reduce((total, activity) => total + activity.perDay, 0),
    shorts: known.reduce((total, activity) => total + activity.shorts, 0),
    long: known.reduce((total, activity) => total + activity.long, 0),
    days: known[0].days.map((entry, index) => ({
      ...entry,
      shorts: known.reduce((total, activity) => total + activity.days[index].shorts, 0),
      long: known.reduce((total, activity) => total + activity.days[index].long, 0),
    })),
    partial: known.some(activity => activity.partial),
  };
}

/** A channel's summary from its live state. */
export function channelSummary({row, youtube, problem}: ChannelSnapshot): ChannelSummary {
  const title = youtube?.channel.title ?? '';
  return {
    id: row.id,
    youtubeChannelId: row.youtubeChannelId,
    name: row.nickname || title || 'YouTube channel',
    nickname: row.nickname,
    title,
    handle: youtube?.channel.handle ?? '',
    picture: youtube?.channel.picture ?? '',
    subscribers: youtube?.channel.subscribers ?? null,
    videosPerDay: row.videosPerDay,
    contentStyle: row.contentStyle,
    notes: row.notes,
    template: {
      highlightColor: row.highlightColor,
      captionFace: row.captionFace,
      captionSize: row.captionSize,
      captionLineHeight: row.captionLineHeight,
      clipTop: row.clipTop,
      captionGap: row.captionGap,
      commentLook: row.commentLook,
    },
    access: row.access,
    url: `https://www.youtube.com/channel/${row.youtubeChannelId}`,
    health: youtube
      ? channelHealth(youtube.videos, row.videosPerDay)
      : {state: 'unavailable', problem},
    activity: youtube ? uploadActivity(youtube.videos) : null,
  };
}

/** The next scheduled uploads across every channel, soonest first, and how many there are. */
/** The connected channels, for the Uploads page's channel filter. */
export async function uploadChannels(): Promise<{id: string; name: string; picture: string}[]> {
  const snapshots = await allSnapshots();
  return snapshots
    .map(snap => channelSummary(snap))
    .map(channel => ({id: channel.id, name: channel.name, picture: channel.picture}))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function upcomingUploads(
  limit = 12,
): Promise<{uploads: UpcomingUpload[]; total: number}> {
  const snapshots = await allSnapshots();
  const all = snapshots
    .flatMap(snap => {
      const channel = channelSummary(snap);
      return groupVideos(snap.youtube?.videos ?? []).scheduled.map(video => ({
        ...video,
        channelId: channel.id,
        channelName: channel.name,
        channelPicture: channel.picture,
      }));
    })
    .sort(byTime);
  return {uploads: all.slice(0, limit), total: all.length};
}
