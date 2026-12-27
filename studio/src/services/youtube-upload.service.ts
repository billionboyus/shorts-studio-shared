/**
 * Uploading a Library video to YouTube, only when the owner asks from the Library. Only a channel
 * with full access (a grant with the youtube scope) can take uploads; read-only channels are
 * refused. Checks the details the way YouTube does (title 1–100 characters, no angle
 * brackets, tags at most 500 characters in all, a schedule in the future), refuses a video that is
 * already on YouTube, reads the file only from inside the workspace, records the new video id on
 * the Library row and files it in the channel's bucket. Also moves the go-live time of a video
 * Studio uploaded that is still scheduled (`pnpm reschedule`, the Library's Reschedule), and deletes
 * such a video for good (`pnpm delete-upload`, the Library's Delete from YouTube). Never changes
 * anything else about a video, and never touches one that is already live.
 * `pnpm upload` (scripts/upload.mjs) uploads delivered files by path with the same checks.
 */
import 'server-only';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {eq} from 'drizzle-orm';
import {db} from '@/db/client';
import {libraryVideos} from '@/db/schema';
import {fail} from '@/lib/errors';
import {isRecord, readString} from '@/lib/validation';
import {accessToken, channelRow, forgetChannelReads} from './channels.service';
import {channelNamed} from '@/lib/channel-match';
import {
  bucketForConnectedChannel,
  channelNames,
  libraryVideo,
  libraryVideoAt,
  videoFile,
} from './library.service';
import {
  deleteVideo,
  setPublishAt,
  uploadVideo,
  videoStatus,
  type UploadDetails,
} from './youtube/youtube';

const file = 'src/services/youtube-upload.service.ts';
/** The biggest file read into memory for one upload (YouTube Shorts are far smaller). */
const MAX_BYTES = 2 * 1024 ** 3;
/** YouTube needs a scheduled time at least this far ahead. */
const MIN_LEAD_MS = 15 * 60_000;
const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.webm': 'video/webm',
};

/** Title: 1–100 characters, no "<" or ">" (YouTube rejects them). */
function readTitle(value: unknown) {
  const title = readString(value, {
    message: 'Give the video a title of at most 100 characters.',
    max: 100,
    required: true,
  }).trim();
  if (/[<>]/.test(title)) fail('Titles can’t contain < or >.');
  return title;
}

function readDescription(value: unknown) {
  const description = readString(value ?? '', {
    message: 'Keep the description under 5,000 characters.',
    max: 5000,
  });
  if (/[<>]/.test(description)) fail('Descriptions can’t contain < or >.');
  return description;
}

/** Tags: a list of strings, each counted the way YouTube counts them (quoted when spaced). */
function readTags(value: unknown) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every(tag => typeof tag === 'string'))
    fail('Send tags as a list.');
  const tags = [...new Set(value.map(tag => tag.trim().replace(/^#/, '')).filter(Boolean))];
  const length = tags.reduce((sum, tag) => sum + tag.length + (tag.includes(' ') ? 2 : 0), 0);
  if (length + Math.max(tags.length - 1, 0) > 500)
    fail('Keep the tags under 500 characters in all.');
  if (tags.some(tag => /[<>]/.test(tag))) fail('Tags can’t contain < or >.');
  return tags;
}

function readPrivacy(value: unknown): UploadDetails['privacy'] {
  if (value === 'private' || value === 'unlisted' || value === 'public') return value;
  fail('Choose public, unlisted or private.');
}

/** An optional go-live time: an ISO date at least 15 minutes ahead, or null. */
function readPublishAt(value: unknown, now: number) {
  if (value === null || value === undefined || value === '') return null;
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  if (Number.isNaN(time)) fail('Choose a valid time to publish.');
  if (time < now + MIN_LEAD_MS) fail('Schedule it at least 15 minutes from now.');
  return new Date(time).toISOString();
}

/** Uploads one Library video to a full-access channel; returns the new video's id and link. */
export async function uploadToYouTube(id: unknown, input: unknown) {
  if (!isRecord(input)) fail('Send the upload details.');
  const video = await libraryVideo(id);
  if (video.posting.status === 'uploaded') fail('This video is already on YouTube.', 409);
  const channel = await channelRow(input.channelId);
  if (channel.access !== 'full')
    fail(
      'This channel is connected read-only. Connect it again from Channels to give Studio full access.',
      403,
    );
  const details: UploadDetails = {
    title: readTitle(input.title),
    description: readDescription(input.description),
    tags: readTags(input.tags),
    categoryId: '24',
    privacy: readPrivacy(input.privacy),
    publishAt: readPublishAt(input.publishAt, Date.now()),
  };
  const source = await videoFile(video.id);
  const contentType = CONTENT_TYPES[path.extname(source.path).toLowerCase()];
  if (!contentType) fail('YouTube uploads need an MP4, MOV, M4V or WebM file.');
  if (source.size > MAX_BYTES) fail('This file is too big to upload from Studio.');
  const token = await accessToken(channel);
  console.info(`[UPLOAD] YouTube upload requested | file: ${file}`);
  let result: {id: string};
  try {
    result = await uploadVideo(token, {bytes: await readFile(source.path), contentType}, details);
  } catch (error) {
    console.warn(`[UPLOAD] YouTube upload failed - YouTube refused or unreachable | file: ${file}`);
    throw error;
  }
  await db()
    .update(libraryVideos)
    .set({
      youtubeVideoId: result.id,
      uploadedChannelId: channel.id,
      uploadedAt: new Date(),
      publishAt: details.publishAt ? new Date(details.publishAt) : null,
      // Filed in the channel's bucket, made the first time this channel gets an upload.
      bucketId: await bucketForConnectedChannel(channel.id),
    })
    .where(eq(libraryVideos.id, video.id));
  // The channel's video list changed: the next page visit reads it again.
  forgetChannelReads(channel.id);
  console.info(`[UPLOAD] YouTube upload succeeded | file: ${file}`);
  return {videoId: result.id, url: `https://youtube.com/shorts/${result.id}`};
}

/**
 * What `pnpm upload` would send for `file`: the Library video, the full-access channel (the one
 * `channel` names, else the one its plan entry names) and the plan's title, description (with
 * the disclaimer) and tags, as the Library's upload window fills them in.
 */
export async function plannedUpload(file: string, channel = '') {
  const video = await libraryVideoAt(file);
  if (video.posting.status === 'uploaded') fail(`${video.name} is already on YouTube.`, 409);
  const named = channel || video.channel;
  if (!named) fail(`${video.name} has no channel in its plan; pass --channel.`);
  const target = channelNamed(await channelNames(), named);
  if (!target) fail(`No connected channel is called “${named}”.`, 404);
  if (target.access !== 'full')
    fail(`${target.name} is connected read-only. Connect it again from Channels.`, 403);
  return {
    id: video.id,
    name: video.name,
    channel: {id: target.id, name: target.name},
    title: video.title.slice(0, 100),
    description: video.description,
    tags: video.tags,
  };
}

/** Uploads a delivered file by path (`pnpm upload`), scheduled at `publishAt` when given. */
export async function uploadLibraryFile(
  file: string,
  options: {channel?: string; publishAt?: string | null; privacy?: string},
) {
  const plan = await plannedUpload(file, options.channel);
  return uploadToYouTube(plan.id, {
    channelId: plan.channel.id,
    title: plan.title,
    description: plan.description,
    tags: plan.tags,
    privacy: options.privacy ?? 'private',
    publishAt: options.publishAt ?? null,
  });
}

/**
 * Moves a scheduled video Studio uploaded to a new go-live time (at least 15 minutes ahead). Only
 * while YouTube still has it private with a future publishAt: a video already live is refused,
 * so this can never take a public video down.
 */
export async function rescheduleOnYouTube(id: unknown, input: unknown) {
  if (!isRecord(input)) fail('Send the new time.');
  const now = Date.now();
  const publishAt = readPublishAt(input.publishAt, now);
  if (!publishAt) fail('Choose the new time to publish.');
  const {row, videoId, channel, token, status} = await scheduledUpload(id, now, 'moved');
  console.info(`[UPLOAD] Reschedule requested | file: ${file}`);
  await setPublishAt(token, videoId, status, publishAt);
  await db()
    .update(libraryVideos)
    .set({publishAt: new Date(publishAt)})
    .where(eq(libraryVideos.id, row.id));
  forgetChannelReads(channel.id);
  console.info(`[UPLOAD] Reschedule succeeded | file: ${file}`);
  return {videoId, url: `https://youtube.com/shorts/${videoId}`, publishAt};
}

/**
 * A video Studio uploaded that YouTube still has private with a future publishAt, with its
 * channel, a token and its status. Anything else (not uploaded by Studio, already live, gone) is
 * refused, so moving or deleting can never touch a live video.
 */
async function scheduledUpload(id: unknown, now: number, verb: 'moved' | 'deleted') {
  const video = await libraryVideo(id);
  const [row] = await db().select().from(libraryVideos).where(eq(libraryVideos.id, video.id));
  if (!row?.youtubeVideoId || !row.uploadedChannelId)
    fail(`Only videos Studio uploaded can be ${verb}.`, 409);
  const channel = await channelRow(row.uploadedChannelId);
  if (channel.access !== 'full')
    fail('This channel is connected read-only. Connect it again from Channels.', 403);
  const token = await accessToken(channel);
  const status = await videoStatus(token, row.youtubeVideoId);
  if (!status) fail('YouTube no longer has this video.', 404);
  const current = typeof status.publishAt === 'string' ? Date.parse(status.publishAt) : NaN;
  if (status.privacyStatus !== 'private' || !(current > now))
    fail(`This video is no longer scheduled on YouTube, so it can’t be ${verb} here.`, 409);
  return {row, videoId: row.youtubeVideoId, channel, token, status};
}

/**
 * Deletes a scheduled video Studio uploaded, for good, and clears the upload from its Library row
 * (the file stays, shown as not posted, so it can be uploaded again). A live video is refused.
 */
export async function deleteFromYouTube(id: unknown) {
  const {row, videoId, channel, token} = await scheduledUpload(id, Date.now(), 'deleted');
  console.info(`[UPLOAD] YouTube delete requested | file: ${file}`);
  await deleteVideo(token, videoId);
  await db()
    .update(libraryVideos)
    .set({youtubeVideoId: null, uploadedChannelId: null, uploadedAt: null, publishAt: null})
    .where(eq(libraryVideos.id, row.id));
  forgetChannelReads(channel.id);
  console.info(`[UPLOAD] YouTube delete succeeded | file: ${file}`);
  return {videoId};
}

/** `pnpm reschedule` / `pnpm delete-upload`: the Library video at `file`, its YouTube id and go-live time. */
export async function scheduledFile(file: string) {
  const video = await libraryVideoAt(file);
  if (video.posting.status !== 'uploaded') fail(`${video.name} isn’t on YouTube yet.`, 409);
  return {
    id: video.id,
    name: video.name,
    title: video.title,
    videoId: video.posting.videoId,
    publishAt: video.posting.publishAt,
  };
}
