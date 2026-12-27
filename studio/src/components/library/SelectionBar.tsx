'use client';
/**
 * The bar shown while videos are ticked: move them to a bucket, mark them posted, show them
 * together in Finder, copy their titles and descriptions, archive or restore them, or move them
 * to the Trash. Windows open through `onDialog`.
 */
import {Archive, ArchiveArrowUp, FolderOpen, Trash, X} from 'lucide-react';
import {ApiButton} from '@/components/ui/ApiButton';
import {formatBytes} from '@/lib/format';
import type {LibraryVideoSummary} from '@/types';
import type {LibraryDialog} from './LibraryDialogs';
import {revealVideos, videoAction} from './library-api';

export function SelectionBar({
  videos,
  onDialog,
  onClear,
  onChanged,
}: {
  videos: LibraryVideoSummary[];
  onDialog: (dialog: LibraryDialog) => void;
  onClear: () => void;
  onChanged: () => void;
}) {
  const ids = videos.map(video => video.id);
  const archived = videos.every(video => video.archived);
  const size = videos.reduce((sum, video) => sum + video.size, 0);
  return (
    <div className="selection-bar" role="region" aria-label="Selected videos">
      <strong>
        {videos.length} selected <span className="muted">· {formatBytes(size)}</span>
      </strong>
      <div className="row row-wrap">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onDialog({kind: 'bucket', videos})}
        >
          Move to bucket
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onDialog({kind: 'posted', videos})}
        >
          Mark as posted
        </button>
        <ApiButton className="btn btn-secondary btn-sm" action={() => revealVideos(ids)}>
          <FolderOpen size={14} aria-hidden="true" />
          Show in Finder
        </ApiButton>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onDialog({kind: 'essentials', videos})}
        >
          Copy titles and descriptions
        </button>
        <ApiButton
          className="btn btn-secondary btn-sm"
          action={() => videoAction(ids, archived ? 'restore' : 'archive')}
          onDone={() => {
            onClear();
            onChanged();
          }}
        >
          {archived ? (
            <ArchiveArrowUp size={14} aria-hidden="true" />
          ) : (
            <Archive size={14} aria-hidden="true" />
          )}
          {archived ? 'Restore' : 'Archive'}
        </ApiButton>
        <button
          type="button"
          className="btn btn-danger-outline btn-sm"
          onClick={() => onDialog({kind: 'trash', videos})}
        >
          <Trash size={14} aria-hidden="true" />
          Delete
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Clear selection"
          onClick={onClear}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
