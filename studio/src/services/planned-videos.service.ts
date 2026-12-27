/**
 * The owner's planned videos: what should go out on which channel and day, and whether it has
 * been uploaded. A planned video "needs upload" (or is overdue after its day) until it is linked
 * to its YouTube upload; once linked, its state is the upload's live state. An unlinked plan with
 * the same title as an unlinked upload gets that upload as a one-click suggestion.
 */
import 'server-only';
import {and, asc, eq, isNull} from 'drizzle-orm';
import {db} from '@/db/client';
import {plannedVideos} from '@/db/schema';
import {fail} from '@/lib/errors';
import {isUuid, readDay, readString, readVideoId} from '@/lib/validation';
import type {ChannelDetail, PlannedVideoSummary, VideoSummary} from '@/types';
import {channelRow} from './channels.service';
import {
  allSnapshots,
  channelSummary,
  groupVideos,
  snapshot,
  type ChannelSnapshot,
} from './uploads.service';

const file = 'src/services/planned-videos.service.ts';
type PlannedRow = typeof plannedVideos.$inferSelect;

/** Today's date (YYYY-MM-DD) on the server's clock. */
function today() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const normalize = (title: string) => title.trim().toLowerCase().replace(/\s+/g, ' ');

/** The plans of one channel, with their live states. */
function plannedSummaries(rows: PlannedRow[], snap: ChannelSnapshot): PlannedVideoSummary[] {
  const videos = snap.youtube?.videos ?? [];
  const linked = new Set(rows.map(row => row.youtubeVideoId).filter(Boolean));
  const unlinkedUploads = videos.filter(video => !linked.has(video.id));
  const channelName = channelSummary(snap).name;
  const day = today();
  return rows.map(row => {
    const video = row.youtubeVideoId
      ? (videos.find(item => item.id === row.youtubeVideoId) ?? null)
      : null;
    const state = row.youtubeVideoId
      ? (video?.state ?? 'linked')
      : row.targetDate < day
        ? 'overdue'
        : 'needs-upload';
    const suggestion = row.youtubeVideoId
      ? null
      : (unlinkedUploads.find(item => normalize(item.title) === normalize(row.title)) ?? null);
    return {
      id: row.id,
      channelId: row.channelId,
      channelName,
      title: row.title,
      targetDate: row.targetDate,
      state,
      video,
      suggestion,
    };
  });
}

/** Every plan that still needs an upload, soonest first, across all channels. */
export async function plansNeedingUpload(): Promise<PlannedVideoSummary[]> {
  const rows = await db()
    .select()
    .from(plannedVideos)
    .where(isNull(plannedVideos.youtubeVideoId))
    .orderBy(asc(plannedVideos.targetDate), asc(plannedVideos.createdAt));
  const snapshots = await allSnapshots();
  return snapshots
    .flatMap(snap =>
      plannedSummaries(
        rows.filter(row => row.channelId === snap.row.id),
        snap,
      ),
    )
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
}

/** One channel's page: summary, uploads by group, and its plans. */
export async function channelDetail(id: unknown): Promise<ChannelDetail> {
  const snap = await snapshot(id);
  const rows = await db()
    .select()
    .from(plannedVideos)
    .where(eq(plannedVideos.channelId, snap.row.id))
    .orderBy(asc(plannedVideos.targetDate), asc(plannedVideos.createdAt));
  return {
    channel: channelSummary(snap),
    ...groupVideos(snap.youtube?.videos ?? []),
    planned: plannedSummaries(rows, snap),
  };
}

/** Adds a planned video to a channel. */
export async function addPlannedVideo(input: {
  channelId: unknown;
  title: unknown;
  targetDate: unknown;
}) {
  const channel = await channelRow(input.channelId);
  const title = readString(input.title, {
    message: 'Give the video a title of at most 120 characters.',
    max: 120,
    required: true,
  }).trim();
  const targetDate = readDay(input.targetDate, 'Choose the day it should go out.');
  await db().insert(plannedVideos).values({channelId: channel.id, title, targetDate});
  console.info(`[PLANNED] Planned video added | file: ${file}`);
}

async function plannedRow(id: unknown): Promise<PlannedRow> {
  if (!isUuid(id)) fail('Planned video not found', 404);
  const [row] = await db().select().from(plannedVideos).where(eq(plannedVideos.id, id));
  if (!row) fail('Planned video not found', 404);
  return row;
}

/**
 * Links a plan to its upload (which must be one of the channel's latest uploads and not linked to
 * another plan), or unlinks it with `videoId: null`.
 */
export async function linkPlannedVideo(id: unknown, videoId: unknown) {
  const row = await plannedRow(id);
  if (videoId === null) {
    await db()
      .update(plannedVideos)
      .set({youtubeVideoId: null})
      .where(eq(plannedVideos.id, row.id));
    return;
  }
  const video = readVideoId(videoId, 'Choose one of the channel’s uploads.');
  const snap = await snapshot(row.channelId);
  if (!snap.youtube) fail(snap.problem || 'YouTube could not be reached for this channel.', 502);
  if (!snap.youtube.videos.some((item: VideoSummary) => item.id === video))
    fail('Choose one of the channel’s latest uploads.');
  const [taken] = await db()
    .select({id: plannedVideos.id})
    .from(plannedVideos)
    .where(
      and(eq(plannedVideos.channelId, row.channelId), eq(plannedVideos.youtubeVideoId, video)),
    );
  if (taken && taken.id !== row.id) fail('That upload is already linked to another planned video.');
  await db().update(plannedVideos).set({youtubeVideoId: video}).where(eq(plannedVideos.id, row.id));
  console.info(`[PLANNED] Planned video linked | file: ${file}`);
}

/** Deletes a planned video. */
export async function deletePlannedVideo(id: unknown) {
  const row = await plannedRow(id);
  await db().delete(plannedVideos).where(eq(plannedVideos.id, row.id));
}
