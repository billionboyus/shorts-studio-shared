/**
 * A compact list of uploads: small thumbnail, title (opens on YouTube), when, format and (unless
 * every video in the list has the same state) state. The first few show; the rest fold under a
 * "Show N more" toggle (native <details>, no script). Thumbnails load straight from YouTube
 * (`unoptimized`): private and scheduled videos' links are signed and short-lived, and too slow
 * for the image proxy.
 */
import Image from 'next/image';
import type {LucideIcon} from 'lucide-react';
import {EmptyState} from '@/components/ui/EmptyState';
import {formatDateTime, formatRelative} from '@/lib/format';
import type {VideoSummary} from '@/types';
import {FormatBadge} from './FormatBadge';
import {StateBadge} from './StateBadge';
import {NewTabLink} from '@/components/ui/NewTabLink';

function VideoRow({video, showState}: {video: VideoSummary; showState: boolean}) {
  return (
    <li className="list-item list-item-compact">
      {video.thumbnail ? (
        <Image
          unoptimized
          className="video-thumb video-thumb-sm"
          src={video.thumbnail}
          alt=""
          width={64}
          height={36}
        />
      ) : (
        <span className="video-thumb video-thumb-sm" />
      )}
      <div className="list-text">
        <NewTabLink className="list-title truncate" href={video.url} iconSize={13}>
          {video.title || 'Untitled'}
        </NewTabLink>
        <span className="list-meta" title={formatDateTime(video.time)}>
          {video.state === 'scheduled' ? 'Goes live ' : ''}
          {formatRelative(video.time)}
        </span>
      </div>
      <span className="row">
        <FormatBadge video={video} />
        {showState && <StateBadge state={video.state} />}
      </span>
    </li>
  );
}

export function VideoList({
  videos,
  empty,
  emptyIcon,
  limit = 5,
  showState = true,
}: {
  videos: VideoSummary[];
  empty: string;
  emptyIcon: LucideIcon;
  /** How many show before the rest fold away. */
  limit?: number;
  /** Off when the panel's title already says the state ("Scheduled"). */
  showState?: boolean;
}) {
  if (!videos.length) return <EmptyState icon={emptyIcon} title={empty} />;
  const shown = videos.slice(0, limit);
  const rest = videos.slice(limit);
  return (
    <>
      <ul className="list">
        {shown.map(video => (
          <VideoRow key={video.id} video={video} showState={showState} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details className="list-more">
          <summary>Show {rest.length} more</summary>
          <ul className="list">
            {rest.map(video => (
              <VideoRow key={video.id} video={video} showState={showState} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
