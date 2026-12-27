'use client';
/**
 * The pop-up player, a copy of the classic Studio's player dialog: the title (the file name for a
 * preview) and a line with its folder, quality and size; the video, centred, a Short as tall as
 * 72% of the window; and Show in Finder and Upload (finals that aren't archived) under it.
 */
import {FolderOpen, Upload} from 'lucide-react';
import {Modal} from '@/components/ui/Modal';
import {useAction} from '@/hooks/useAction';
import {formatBytes, formatQuality} from '@/lib/format';
import type {LibraryVideoSummary} from '@/types';
import type {LibraryDialog} from './LibraryDialogs';
import {mediaUrl, posterUrl, revealVideos} from './library-api';

export function VideoPopup({
  video,
  onClose,
  onDialog,
}: {
  video: LibraryVideoSummary | null;
  onClose: () => void;
  /** Opens the upload window (the player closes first): shows Upload for finals. */
  onDialog?: (dialog: LibraryDialog) => void;
}) {
  const short = video?.format === 'short';
  return (
    <Modal
      open={!!video}
      onClose={onClose}
      size={short ? 'player' : 'wide'}
      bare
      title={video?.title}
    >
      {video && <PlayerDialog key={video.id} video={video} onDialog={onDialog} />}
    </Modal>
  );
}

function PlayerDialog({
  video,
  onDialog,
}: {
  video: LibraryVideoSummary;
  onDialog?: (dialog: LibraryDialog) => void;
}) {
  const {run, error} = useAction();
  const preview = video.kind === 'preview';
  const short = video.format === 'short';
  const facts = [
    `${video.folder.split('/').slice(-2).join('/')}/${video.name}`,
    formatQuality(video.width, video.height),
    formatBytes(video.size),
    preview ? 'preview' : '',
  ].filter(Boolean);
  return (
    <div className="player-dialog">
      <div className="player-head">
        <h2 className="player-title" title={preview ? video.name : video.title}>
          {preview ? video.name : video.title}
        </h2>
        <p className="player-path" title={video.path}>
          {facts.join(' · ')}
        </p>
      </div>
      <video
        className={`player-video${short ? ' player-video-short' : ''}`}
        src={mediaUrl(video.id)}
        poster={posterUrl(video.id)}
        controls
        autoPlay
        playsInline
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="player-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => void run(() => revealVideos([video.id]))}
        >
          <FolderOpen size={15} aria-hidden="true" />
          Show in Finder
        </button>
        {onDialog && !preview && !video.archived && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onDialog({kind: 'upload', videos: [video]})}
          >
            <Upload size={15} aria-hidden="true" />
            Upload
          </button>
        )}
      </div>
    </div>
  );
}
