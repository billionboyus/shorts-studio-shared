'use client';
/**
 * One video in the Library table: tick box, poster with its length, title, and under it where the
 * footage came from (the file name when no plan file gives a link) and the channel the video was
 * made for or posted to; then its status with its go-live time, and its actions: Upload to YouTube
 * (Delete from YouTube while it is scheduled, Open on YouTube once it is live), Show in Finder and
 * the "…" menu.
 * Clicking the poster or title opens the pop-up player.
 */
import {ExternalLink, FolderOpen, Trash2, Upload} from 'lucide-react';
import Link from 'next/link';
import {ChannelAvatar} from '@/components/channels/ChannelAvatar';
import {DropdownMenu} from '@/components/ui/DropdownMenu';
import {formatDay, formatRelative, formatSource, formatTime, localDay} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {LibraryVideoSummary, LibraryView} from '@/types';
import type {LibraryDialog} from './LibraryDialogs';
import {PostingBadge} from './PostingBadge';
import {VideoThumb} from './VideoThumb';
import {useVideoMenu} from './video-menu';
import {NewTabLink} from '@/components/ui/NewTabLink';

export function LibraryRow({
  video,
  channel,
  selected,
  onToggle,
  onPlay,
  onDialog,
  onChanged,
}: {
  video: LibraryVideoSummary;
  /** The connected channel it was made for or posted to, if any. */
  channel?: LibraryView['channels'][number];
  selected: boolean;
  onToggle: () => void;
  onPlay: () => void;
  onDialog: (dialog: LibraryDialog) => void;
  onChanged: () => void;
}) {
  const {items, error, reveal} = useVideoMenu(video, {onDialog, onChanged});
  const {posting} = video;
  return (
    <tr className={selected ? 'row-selected' : undefined}>
      <td className="cell-check">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={`Select ${video.title}`}
        />
      </td>
      <td>
        <div className="media-cell">
          <button type="button" className="media-open" onClick={onPlay} tabIndex={-1}>
            <VideoThumb video={video} />
          </button>
          <span className="media-copy">
            <button type="button" className="media-open media-title" onClick={onPlay}>
              <strong className="truncate">{video.title}</strong>
            </button>
            <span className="media-route">
              <small className="source-list">
                {video.kind === 'preview' && (
                  <span className="file-kind file-kind-draft">Draft · </span>
                )}
                {video.sources.length ? (
                  video.sources.map((url, index) => (
                    <span key={url} className="source-item">
                      {index > 0 && <span aria-hidden="true">·</span>}
                      <NewTabLink
                        className="source-link truncate"
                        href={url}
                        icon={ExternalLink}
                        iconSize={11}
                        title={`${url} (opens in a new tab)`}
                      >
                        {formatSource(url)}
                      </NewTabLink>
                    </span>
                  ))
                ) : (
                  <span className="truncate" title="No source link in its plan file">
                    {video.name}
                  </span>
                )}
              </small>
              {channel && (
                <Link
                  className="posted-to"
                  href={paths.channel(channel.id)}
                  title={`${video.posting.status === 'not-posted' ? 'Made for' : 'Posted to'} ${channel.name}`}
                >
                  <ChannelAvatar name={channel.name} picture={channel.picture} size={14} />
                  <span className="truncate">{channel.name}</span>
                </Link>
              )}
            </span>
          </span>
        </div>
        {error && (
          <p className="row-error" role="alert">
            {error}
          </p>
        )}
      </td>
      <td className="hide-mobile cell-status">
        <PostingBadge posting={posting} />
        {posting.status === 'uploaded' && posting.publishAt && (
          <time
            className="posting-time"
            dateTime={posting.publishAt}
            title={`${posting.scheduled ? 'Goes live' : 'Went live'} ${formatRelative(posting.publishAt)}`}
          >
            {formatDay(localDay(posting.publishAt))}, {formatTime(posting.publishAt)}
          </time>
        )}
        {video.archived && <span className="badge badge-plain">Archived</span>}
      </td>
      <td className="cell-actions cell-actions-wide">
        <div className="row row-end">
          {posting.status !== 'uploaded' ? (
            <button
              type="button"
              className="btn btn-accent btn-icon"
              aria-label={`Upload ${video.title} to YouTube`}
              title="Upload to YouTube"
              onClick={() => onDialog({kind: 'upload', videos: [video]})}
            >
              <Upload size={15} aria-hidden="true" />
            </button>
          ) : posting.scheduled ? (
            <button
              type="button"
              className="btn btn-danger-soft btn-icon"
              aria-label={`Delete ${video.title} from YouTube`}
              title="Delete from YouTube"
              onClick={() => onDialog({kind: 'unupload', videos: [video]})}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          ) : (
            <NewTabLink
              className="btn btn-secondary btn-icon"
              href={posting.url}
              icon={ExternalLink}
              title="Open on YouTube (new tab)"
            >
              <span className="sr-only">Open on YouTube</span>
            </NewTabLink>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            aria-label="Show in Finder"
            title="Show in Finder"
            onClick={reveal}
          >
            <FolderOpen size={15} aria-hidden="true" />
          </button>
          <DropdownMenu label={`Actions for ${video.title}`} items={items} />
        </div>
      </td>
    </tr>
  );
}
