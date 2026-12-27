'use client';
/**
 * The Uploads page's history: every video Studio knows went out, uploaded from Studio or a review
 * batch (with its YouTube link and publish time) or marked as posted by hand (with the channel).
 * One compact row each: poster, title, where and when, status, and Delete from YouTube while it is
 * still scheduled. Clicking a video opens the player.
 */
import {useState} from 'react';
import {ClockArrowUp, ExternalLink} from 'lucide-react';
import {PostingBadge} from '@/components/library/PostingBadge';
import {VideoPopup} from '@/components/library/VideoPopup';
import {posterUrl} from '@/components/library/library-api';
import {EmptyState} from '@/components/ui/EmptyState';
import {formatDateTime, formatDuration} from '@/lib/format';
import {DeleteUploadButton} from './DeleteUploadButton';
import type {LibraryVideoSummary, UploadRecord} from '@/types';
import {NewTabLink} from '@/components/ui/NewTabLink';

/** The row's second line: format, length and where it went. */
function details(video: LibraryVideoSummary) {
  const parts = [video.format === 'short' ? 'Short' : 'Video'];
  if (video.duration !== null) parts.push(formatDuration(video.duration));
  if (video.posting.status === 'posted') parts.push(video.posting.channel);
  return parts.join(' · ');
}

export function UploadRecordsTable({records}: {records: UploadRecord[]}) {
  const [playing, setPlaying] = useState<LibraryVideoSummary | null>(null);
  if (!records.length)
    return (
      <EmptyState
        icon={ClockArrowUp}
        title="Nothing posted yet"
        text="Videos you upload from Studio, or mark as posted in the Library, are listed here."
      />
    );
  return (
    <>
      <ul className="record-list">
        {records.map(({video, at}) => (
          <li key={video.id} className="record-row">
            <button type="button" className="record-main" onClick={() => setPlaying(video)}>
              <span className="record-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local poster from the API */}
                <img src={posterUrl(video.id)} alt="" loading="lazy" />
              </span>
              <span className="media-copy">
                <strong className="truncate">{video.title}</strong>
                <small className="truncate">{details(video)}</small>
              </span>
            </button>
            <span className="record-when hide-mobile">{at ? formatDateTime(at) : '—'}</span>
            <span className="record-status">
              <PostingBadge posting={video.posting} />
            </span>
            {video.posting.status === 'uploaded' && video.posting.scheduled ? (
              <DeleteUploadButton id={video.id} title={video.title} />
            ) : (
              <span className="record-link-gap" />
            )}
            {video.posting.status === 'uploaded' ? (
              <NewTabLink
                className="btn btn-ghost btn-icon btn-sm"
                href={video.posting.url}
                icon={ExternalLink}
                title="Open on YouTube (new tab)"
              >
                <span className="sr-only">Open on YouTube</span>
              </NewTabLink>
            ) : (
              <span className="record-link-gap" />
            )}
          </li>
        ))}
      </ul>
      <VideoPopup video={playing} onClose={() => setPlaying(null)} />
    </>
  );
}
