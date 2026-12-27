/**
 * The Library's calls to the API (one place for the paths and bodies): actions on videos, Show in
 * Finder, uploads to YouTube and moving or deleting a scheduled one, buckets, and the media URLs the player and posters use.
 */
import {apiRequest} from '@/lib/api-client';

export type VideoActionName =
  'bucket' | 'archive' | 'restore' | 'posted' | 'unposted' | 'final' | 'preview' | 'trash';

export function videoAction(
  ids: string[],
  action: VideoActionName,
  extra: {bucketId?: string | null; channel?: string} = {},
) {
  return apiRequest<{count: number}>('library/videos', {body: {ids, action, ...extra}});
}

export function revealVideos(ids: string[]) {
  return apiRequest<{count: number}>('library/reveal', {body: {ids}});
}

/** What the upload window sends; `publishAt` is an ISO time or null. */
export type UploadForm = {
  channelId: string;
  title: string;
  description: string;
  tags: string[];
  privacy: 'private' | 'unlisted' | 'public';
  publishAt: string | null;
};

export function uploadToYouTube(id: string, form: UploadForm) {
  return apiRequest<{videoId: string; url: string}>(`library/${id}/upload`, {body: form});
}

/** Moves a scheduled upload's go-live time (`publishAt` is an ISO time). */
export function rescheduleVideo(id: string, publishAt: string) {
  return apiRequest<{videoId: string; url: string; publishAt: string}>(`library/${id}/reschedule`, {
    body: {publishAt},
  });
}

/** Deletes a scheduled upload from YouTube for good (the file stays in the Library). */
export function deleteUpload(id: string) {
  return apiRequest<{videoId: string}>(`library/${id}/delete-upload`, {body: {}});
}

export function createBucket(name: string, channelId: string | null) {
  return apiRequest('library/buckets', {body: {name, channelId}});
}

export function deleteBucket(id: string) {
  return apiRequest(`library/buckets/${id}/delete`, {body: {}});
}

export const mediaUrl = (id: string) => `/api/library/${id}/media`;
export const posterUrl = (id: string) => `/api/library/${id}/poster`;

/** "TITLE: …", a blank line, "DESCRIPTION:" and the description, joined by "---" lines. */
export function essentialsText(videos: {title: string; description: string}[]) {
  return videos
    .map(video => `TITLE: ${video.title}\n\nDESCRIPTION:\n${video.description}`)
    .join('\n\n---\n\n');
}
