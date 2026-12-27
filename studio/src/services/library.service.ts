/**
 * The Library: the rendered videos in the workspace's channel-shorts/ folders and the owner's
 * records about them. A scan keeps the `library_videos` rows in step with the disk (a moved file
 * keeps its row through its device/inode identity; a vanished file loses it). Finals go to the
 * Library page, drafts and work files to Previews. The owner sorts videos into buckets, archives
 * them, marks them posted, shows them in Finder, or moves them to the Trash. Files are never
 * deleted for good and never stored in the database.
 */
import 'server-only';
import path from 'node:path';
import {and, desc, eq, inArray, isNotNull, sql} from 'drizzle-orm';
import {db} from '@/db/client';
import {channelNamed} from '@/lib/channel-match';
import {libraryBuckets, libraryVideos} from '@/db/schema';
import {fail} from '@/lib/errors';
import {isUuid, readString} from '@/lib/validation';
import {trashDir, workspaceRoot} from '@/config/env';
import type {
  BucketCardSummary,
  LibraryTotals,
  LibraryBucketSummary,
  LibraryFolders,
  LibraryPosting,
  LibraryVideoSummary,
  LibraryView,
  PreviewGroup,
  UploadRecord,
} from '@/types';
import {probeVideo, posterFrame} from './media/ffmpeg';
import {publishMetaFor, withDisclaimer} from './media/publish-meta';
import {
  FINAL_FOLDERS,
  MIN_SIZE,
  PREVIEW_FOLDERS,
  SETTLE_MS,
  fileFacts,
  findVideoFiles,
  gatherInFolder,
  isLibraryPath,
  moveToTrash,
  revealInFinder,
  workspaceFolder,
} from './media/workspace-files';
import {allSnapshots, channelSummary} from './uploads.service';

const file = 'src/services/library.service.ts';
type VideoRow = typeof libraryVideos.$inferSelect;

/** The app's own data folder (posters, the "Selected videos" folder), beside the database. */
const dataDir = () => path.resolve(process.cwd(), 'data');

// ---------- scan ----------

type Found = {
  path: string;
  kind: 'final' | 'preview';
  size: number;
  mtimeMs: number;
  identity: string;
};

/** Settled video files big enough to be renders, with their facts. */
async function settledFiles(): Promise<Found[]> {
  const now = Date.now();
  const found: Found[] = [];
  for (const item of await findVideoFiles()) {
    const facts = await fileFacts(item.path);
    if (!facts || facts.size < MIN_SIZE || now - facts.mtimeMs < SETTLE_MS) continue;
    found.push({...item, ...facts});
  }
  return found;
}

/** Runs `work` over `items`, at most `limit` at a time (ffprobe on many files). */
async function inBatches<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  for (let start = 0; start < items.length; start += limit)
    await Promise.all(items.slice(start, start + limit).map(work));
}

async function scan() {
  const found = await settledFiles();
  const rows = await db().select().from(libraryVideos);
  const byPath = new Map(rows.map(row => [row.path, row]));
  const foundPaths = new Set(found.map(item => item.path));

  // A row whose file moved: the same identity now shows up at a path that has no row.
  const unclaimed = new Map(
    found.filter(item => !byPath.has(item.path)).map(item => [item.identity, item]),
  );
  for (const row of rows) {
    if (foundPaths.has(row.path)) continue;
    const moved = unclaimed.get(row.identity);
    if (moved) {
      await db().update(libraryVideos).set({path: moved.path}).where(eq(libraryVideos.id, row.id));
      byPath.set(moved.path, {...row, path: moved.path});
      unclaimed.delete(row.identity);
    } else {
      await db().delete(libraryVideos).where(eq(libraryVideos.id, row.id));
    }
  }

  // New and changed files are measured with ffprobe; unchanged ones keep their measurements.
  const toMeasure = found.filter(item => {
    const row = byPath.get(item.path);
    return !row || row.size !== item.size || row.mtimeMs !== item.mtimeMs;
  });
  await inBatches(toMeasure, 4, async item => {
    const probe = await probeVideo(item.path);
    const row = byPath.get(item.path);
    const facts = {size: item.size, mtimeMs: item.mtimeMs, identity: item.identity, ...probe};
    if (row) await db().update(libraryVideos).set(facts).where(eq(libraryVideos.id, row.id));
    else
      await db()
        .insert(libraryVideos)
        .values({path: item.path, kind: item.kind, ...facts})
        .onConflictDoNothing();
  });
  if (toMeasure.length)
    console.info(`[LIBRARY] Scan succeeded - ${toMeasure.length} files measured | file: ${file}`);
}

// Page loads that arrive together share one scan, and a scan is reused for a few seconds.
let running: Promise<void> | undefined;
let lastScan = 0;

/** Brings the rows in step with the disk (at most every 5 seconds). */
export async function syncLibrary(force = false) {
  if (running) return running;
  if (!force && Date.now() - lastScan < 5_000) return;
  running = scan()
    .catch(error => {
      console.error(
        `[LIBRARY] Scan failed - ${error instanceof Error ? error.name : 'error'} | file: ${file}`,
      );
    })
    .finally(() => {
      lastScan = Date.now();
      running = undefined;
    });
  return running;
}

// ---------- summaries ----------

/** "01-rdj-doomsday-rome-peace.mp4" → "Rdj doomsday rome peace". */
function titleFromName(name: string) {
  const words = path
    .basename(name, path.extname(name))
    .replace(/^\d+[-_]/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return words ? words[0].toUpperCase() + words.slice(1) : name;
}

function videoSummary(row: VideoRow): LibraryVideoSummary {
  const meta = publishMetaFor(row.path);
  // Studio's own upload wins over a plan file's video_id.
  const uploadedId = row.youtubeVideoId ?? meta.videoId;
  const posting: LibraryPosting = uploadedId
    ? {
        status: 'uploaded',
        videoId: uploadedId,
        url: `https://youtube.com/shorts/${uploadedId}`,
        publishAt: row.youtubeVideoId ? (row.publishAt?.toISOString() ?? null) : meta.publishAt,
        scheduled:
          !!row.youtubeVideoId && !!row.uploadedChannelId && Number(row.publishAt) > Date.now(),
      }
    : row.postedChannel
      ? {status: 'posted', channel: row.postedChannel, at: row.postedAt?.toISOString() ?? null}
      : {status: 'not-posted'};
  const known = row.width && row.height && row.duration !== null;
  return {
    id: row.id,
    name: path.basename(row.path),
    path: row.path,
    folder: workspaceFolder(row.path),
    kind: row.kind,
    title: meta.title || titleFromName(row.path),
    description: withDisclaimer(meta.description),
    tags: meta.tags,
    channel: meta.channel,
    sources: meta.sources,
    bucketId: row.bucketId,
    archived: row.archived,
    posting,
    format: !known
      ? 'unknown'
      : row.height! > row.width! && row.duration! <= 180
        ? 'short'
        : 'long',
    duration: row.duration,
    width: row.width,
    height: row.height,
    size: row.size,
    modifiedAt: new Date(row.mtimeMs).toISOString(),
  };
}

/**
 * Connected channels by name (YouTube's title unless renamed) with their pictures, for tying
 * buckets to channels and choosing where to upload.
 */
export async function channelNames() {
  const snapshots = await allSnapshots();
  return snapshots.map(snap => {
    const {youtubeChannelId, name, title, handle, picture} = channelSummary(snap);
    return {
      id: snap.row.id,
      youtubeChannelId,
      name,
      title,
      handle,
      picture,
      access: snap.row.access,
    };
  });
}

async function bucketSummaries(
  rows: VideoRow[],
  channels: {id: string; name: string}[],
): Promise<LibraryBucketSummary[]> {
  const buckets = await db().select().from(libraryBuckets).orderBy(libraryBuckets.name);
  return buckets.map(bucket => ({
    id: bucket.id,
    name: bucket.name,
    channelId: bucket.channelId,
    channelName: channels.find(channel => channel.id === bucket.channelId)?.name ?? null,
    count: rows.filter(row => row.bucketId === bucket.id).length,
  }));
}

/**
 * Finds the connected channel a posted video went to (its id, or null). Studio's own upload knows
 * its channel; a hand-marked post or a plan file's upload is matched by the channel name it was
 * posted to, or the channel bucket it was filed in.
 */
function postedChannelFinder(
  channels: {id: string; name: string}[],
  buckets: {id: string; name: string}[],
) {
  const byName = new Map(channels.map(channel => [channel.name.toLowerCase(), channel.id]));
  const known = new Set(channels.map(channel => channel.id));
  const bucketName = new Map(buckets.map(bucket => [bucket.id, bucket.name.toLowerCase()]));
  return (row: VideoRow) =>
    (row.uploadedChannelId && known.has(row.uploadedChannelId) ? row.uploadedChannelId : null) ??
    (row.postedChannel ? byName.get(row.postedChannel.toLowerCase()) : undefined) ??
    (row.bucketId ? byName.get(bucketName.get(row.bucketId) ?? '') : undefined) ??
    null;
}

/** The Library page: every final (archived included), buckets, and channel names. */
export async function libraryView(): Promise<LibraryView> {
  await syncLibrary();
  const rows = await db()
    .select()
    .from(libraryVideos)
    .where(eq(libraryVideos.kind, 'final'))
    .orderBy(desc(libraryVideos.mtimeMs));
  const channels = await channelNames();
  const posted = await db()
    .select({channel: libraryVideos.postedChannel})
    .from(libraryVideos)
    .where(isNotNull(libraryVideos.postedChannel))
    .orderBy(desc(libraryVideos.postedAt));
  const videos = rows.map(videoSummary);
  const buckets = await bucketSummaries(rows, channels);
  const channelOf = postedChannelFinder(channels, buckets);
  // Each video's channel: the one it went to once uploaded or posted, else the connected channel
  // its plan entry was made for, so the Library shows it before the upload too (the owner,
  // 2026-12-14; the status badge already says whether it is up).
  const channelFor: Record<string, string> = {};
  rows.forEach((row, index) => {
    const video = videos[index];
    const channelId =
      (video.posting.status === 'not-posted' ? null : channelOf(row)) ??
      (video.channel ? channelNamed(channels, video.channel)?.id : undefined);
    if (channelId) channelFor[row.id] = channelId;
  });
  return {
    videos,
    buckets,
    channelFor,
    postedChannels: [...new Set(posted.map(row => row.channel!))],
    channels,
  };
}

/** The slug two renders of the same video share ("01-rdj-peace_preview.mp4" → "rdj-peace"). */
function slugOf(file: string) {
  return path
    .basename(file, path.extname(file))
    .replace(/^\d+[-_]/, '')
    .replace(/(_preview|_960|[-_]workprint|[-_]draft|[-_]wip)$/i, '');
}

/** The Previews page: drafts and work files grouped by folder, newest folder first. */
export async function previewGroups(): Promise<PreviewGroup[]> {
  await syncLibrary();
  const rows = await db().select().from(libraryVideos).orderBy(desc(libraryVideos.mtimeMs));
  const finals = new Set(rows.filter(row => row.kind === 'final').map(row => slugOf(row.path)));
  const groups = new Map<string, PreviewGroup>();
  for (const row of rows.filter(item => item.kind === 'preview')) {
    const folder = workspaceFolder(row.path);
    const group = groups.get(folder) ?? {folder, videos: [], hasFinal: false};
    group.videos.push(videoSummary(row));
    group.hasFinal ||=
      finals.has(slugOf(row.path)) || finals.has(path.basename(path.dirname(row.path)));
    groups.set(folder, group);
  }
  return [...groups.values()];
}

// ---------- actions ----------

/** The rows for a list of ids (1–500 of them, all existing). */
async function rowsFor(ids: unknown): Promise<VideoRow[]> {
  if (!Array.isArray(ids) || !ids.length || ids.length > 500 || !ids.every(isUuid))
    fail('Choose the videos again.');
  const rows = await db().select().from(libraryVideos).where(inArray(libraryVideos.id, ids));
  if (rows.length !== new Set(ids).size)
    fail('Some of these videos are gone. Refresh the page.', 404);
  return rows;
}

async function setOn(rows: VideoRow[], values: Partial<typeof libraryVideos.$inferInsert>) {
  await db()
    .update(libraryVideos)
    .set(values)
    .where(
      inArray(
        libraryVideos.id,
        rows.map(row => row.id),
      ),
    );
}

/** Moves each file to the Trash and forgets its row. A file outside the workspace is refused. */
async function trashRows(rows: VideoRow[]) {
  for (const row of rows) {
    if (!isLibraryPath(row.path)) fail('This file is outside the workspace.', 403);
    await moveToTrash(row.path);
    await db().delete(libraryVideos).where(eq(libraryVideos.id, row.id));
  }
}

export type VideoAction =
  'bucket' | 'archive' | 'restore' | 'posted' | 'unposted' | 'final' | 'preview' | 'trash';

const actions: VideoAction[] = [
  'bucket',
  'archive',
  'restore',
  'posted',
  'unposted',
  'final',
  'preview',
  'trash',
];

/**
 * One action on one or more videos: sort into a bucket (or none), archive or restore, mark posted
 * to a channel (or undo it), move between Library and Previews, or move to the Trash.
 */
export async function updateVideos(input: {
  ids: unknown;
  action: unknown;
  bucketId?: unknown;
  channel?: unknown;
}) {
  const action = input.action as VideoAction;
  if (!actions.includes(action)) fail('Unknown action.');
  const rows = await rowsFor(input.ids);
  console.info(`[LIBRARY] ${action} requested | file: ${file}`);
  switch (action) {
    case 'bucket': {
      const bucketId = input.bucketId ?? null;
      if (bucketId !== null) await bucketRow(bucketId);
      await setOn(rows, {bucketId: bucketId as string | null});
      break;
    }
    case 'archive':
    case 'restore':
      await setOn(rows, {archived: action === 'archive'});
      break;
    case 'posted': {
      const channel = readString(input.channel, {
        message: 'Name the channel in at most 80 characters.',
        max: 80,
        required: true,
      }).trim();
      // A posted video goes into its channel's bucket (made the first time).
      const connected = (await channelNames()).find(
        item => item.name.toLowerCase() === channel.toLowerCase(),
      );
      const bucketId = await bucketForChannel(connected?.id ?? null, connected?.name ?? channel);
      await setOn(rows, {postedChannel: channel, postedAt: new Date(), bucketId});
      break;
    }
    case 'unposted':
      await setOn(rows, {postedChannel: null, postedAt: null});
      break;
    case 'final':
    case 'preview':
      await setOn(rows, {kind: action, kindLocked: true});
      break;
    case 'trash':
      await trashRows(rows);
      break;
  }
  console.info(`[LIBRARY] ${action} succeeded | file: ${file}`);
  return {count: rows.length};
}

/** Shows one video in Finder, or gathers several into data/Selected videos/ and opens that. */
export async function revealVideos(ids: unknown) {
  const rows = await rowsFor(ids);
  if (!rows.every(row => isLibraryPath(row.path))) fail('This file is outside the workspace.', 403);
  if (rows.length === 1) await revealInFinder(rows[0].path);
  else
    await gatherInFolder(
      path.join(dataDir(), 'Selected videos'),
      rows.map(row => row.path),
    );
  return {count: rows.length};
}

/**
 * The sidebar's numbers: Library finals and previews (archived ones not counted), each bucket with
 * its finals, and every cataloged file with the disk space they use (archived included).
 */
export async function libraryTotals(): Promise<LibraryTotals> {
  await syncLibrary();
  const rows = await db()
    .select({
      kind: libraryVideos.kind,
      archived: libraryVideos.archived,
      size: libraryVideos.size,
      bucketId: libraryVideos.bucketId,
    })
    .from(libraryVideos);
  const live = rows.filter(row => !row.archived);
  const buckets = await db()
    .select({id: libraryBuckets.id, name: libraryBuckets.name})
    .from(libraryBuckets)
    .orderBy(libraryBuckets.name);
  return {
    buckets: buckets.map(bucket => ({
      ...bucket,
      count: live.filter(row => row.kind === 'final' && row.bucketId === bucket.id).length,
    })),
    finals: live.filter(row => row.kind === 'final').length,
    previews: live.filter(row => row.kind === 'preview').length,
    files: rows.length,
    bytes: rows.reduce((sum, row) => sum + row.size, 0),
  };
}

/**
 * The Buckets page: every bucket (by name) with its channel, how many of its finals are out, their
 * size and a few posters; then "Unsorted", the finals in no bucket. Archived finals aren't counted.
 */
export async function bucketCards(): Promise<BucketCardSummary[]> {
  const view = await libraryView();
  const live = view.videos.filter(video => !video.archived);
  const card = (
    id: string,
    name: string,
    channel: BucketCardSummary['channel'],
    videos: LibraryVideoSummary[],
  ): BucketCardSummary => ({
    id,
    name,
    channel,
    videos: videos.length,
    notPosted: videos.filter(video => video.posting.status === 'not-posted').length,
    posted: videos.filter(video => video.posting.status !== 'not-posted').length,
    bytes: videos.reduce((sum, video) => sum + video.size, 0),
    // view.videos is newest first.
    posterIds: videos.slice(0, 3).map(video => video.id),
  });
  const cards = view.buckets.map(bucket => {
    const channel = view.channels.find(item => item.id === bucket.channelId);
    return card(
      bucket.id,
      bucket.name,
      channel ? {id: channel.id, name: channel.name, picture: channel.picture} : null,
      live.filter(video => video.bucketId === bucket.id),
    );
  });
  return [
    ...cards,
    card(
      'unsorted',
      'Unsorted',
      null,
      live.filter(video => !video.bucketId),
    ),
  ];
}

/** One Library or Previews video as the pages show it, or a 404. */
export async function libraryVideo(id: unknown): Promise<LibraryVideoSummary> {
  const [row] = await rowsFor([id]).catch(() => fail('Video not found', 404));
  return videoSummary(row);
}

/**
 * The Library video at `file` (an absolute path, or one relative to the working folder), read
 * again from disk first so a render delivered a moment ago is known; a 404 when the Library
 * doesn't hold it.
 */
export async function libraryVideoAt(file: string): Promise<LibraryVideoSummary> {
  await syncLibrary(true);
  const [row] = await db()
    .select()
    .from(libraryVideos)
    .where(eq(libraryVideos.path, path.resolve(file)));
  if (!row) fail('That file isn’t in the Library.', 404);
  return videoSummary(row);
}

/** A video's file for streaming: its path and size, only when it is inside the workspace. */
export async function videoFile(id: unknown) {
  const [row] = await rowsFor([id]).catch(() => fail('Video not found', 404));
  const facts = isLibraryPath(row.path) ? await fileFacts(row.path) : null;
  if (!facts) fail('Video not found', 404);
  return {path: row.path, size: facts.size, name: path.basename(row.path)};
}

/** A poster JPEG of the video (made once per file version, kept in data/posters/). */
export async function videoPoster(id: unknown) {
  const [row] = await rowsFor([id]).catch(() => fail('Video not found', 404));
  if (!isLibraryPath(row.path)) fail('Video not found', 404);
  const target = path.join(dataDir(), 'posters', `${row.id}-${row.mtimeMs}.jpg`);
  return posterFrame(row.path, target).catch(() => fail('No poster for this video', 404));
}

// ---------- buckets ----------

async function bucketRow(id: unknown) {
  if (!isUuid(id)) fail('Bucket not found', 404);
  const [row] = await db().select().from(libraryBuckets).where(eq(libraryBuckets.id, id));
  if (!row) fail('Bucket not found', 404);
  return row;
}

/** Adds a bucket, optionally tied to a connected channel. */
export async function createBucket(input: {name: unknown; channelId?: unknown}) {
  const name = readString(input.name, {
    message: 'Name the bucket in at most 60 characters.',
    max: 60,
    required: true,
  }).trim();
  let channelId: string | null = null;
  if (input.channelId) {
    if (!isUuid(input.channelId)) fail('Choose one of your channels.');
    const channels = await channelNames();
    if (!channels.some(channel => channel.id === input.channelId))
      fail('Choose one of your channels.');
    channelId = input.channelId;
  }
  const [taken] = await db().select().from(libraryBuckets).where(eq(libraryBuckets.name, name));
  if (taken) fail('A bucket with this name already exists.');
  await db().insert(libraryBuckets).values({name, channelId});
  console.info(`[LIBRARY] Bucket created | file: ${file}`);
}

/**
 * The bucket a channel's posts go into, its id: the bucket tied to the channel, else the one with
 * its name (tied to it now), else a new bucket named after the channel. Every channel gets one the
 * first time a video is uploaded or marked posted to it.
 */
export async function bucketForChannel(channelId: string | null, name: string) {
  if (channelId) {
    const [tied] = await db()
      .select({id: libraryBuckets.id})
      .from(libraryBuckets)
      .where(eq(libraryBuckets.channelId, channelId));
    if (tied) return tied.id;
  }
  const bucketName = name.trim().slice(0, 60) || 'YouTube channel';
  const [named] = await db()
    .select()
    .from(libraryBuckets)
    .where(sql`lower(${libraryBuckets.name}) = ${bucketName.toLowerCase()}`);
  if (named) {
    if (channelId && !named.channelId)
      await db().update(libraryBuckets).set({channelId}).where(eq(libraryBuckets.id, named.id));
    return named.id;
  }
  const [created] = await db()
    .insert(libraryBuckets)
    .values({name: bucketName, channelId})
    .returning({id: libraryBuckets.id});
  console.info(`[LIBRARY] Channel bucket created | file: ${file}`);
  return created.id;
}

/** The bucket for a connected channel (named after it as the Library shows it). */
export async function bucketForConnectedChannel(channelId: string) {
  const channel = (await channelNames()).find(item => item.id === channelId);
  return bucketForChannel(channelId, channel?.name ?? 'YouTube channel');
}

/** Deletes a bucket; its videos stay in the Library without a bucket. */
export async function deleteBucket(id: unknown) {
  const row = await bucketRow(id);
  await db()
    .delete(libraryBuckets)
    .where(and(eq(libraryBuckets.id, row.id)));
  console.info(`[LIBRARY] Bucket deleted | file: ${file}`);
}

/** Where the Library looks for videos and where deletes go (the Settings page). */
export function libraryFolders(): LibraryFolders {
  return {
    workspace: workspaceRoot(),
    finals: FINAL_FOLDERS,
    previews: PREVIEW_FOLDERS,
    trash: trashDir(),
  };
}

/**
 * Every video Studio knows went out: uploaded (a plan file's video_id) or marked posted by hand,
 * newest first by its publish or posting time.
 */
export async function uploadRecords(): Promise<UploadRecord[]> {
  await syncLibrary();
  const [rows, channels, buckets] = await Promise.all([
    db().select().from(libraryVideos),
    channelNames(),
    db().select().from(libraryBuckets),
  ]);
  const channelOf = postedChannelFinder(channels, buckets);
  return rows
    .map(row => ({row, video: videoSummary(row)}))
    .filter(({video}) => video.posting.status !== 'not-posted')
    .map(({row, video}) => ({
      video,
      channelId: channelOf(row),
      at:
        video.posting.status === 'uploaded'
          ? video.posting.publishAt
          : video.posting.status === 'posted'
            ? video.posting.at
            : null,
    }))
    .sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));
}
