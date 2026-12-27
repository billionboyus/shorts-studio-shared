/**
 * The channel's latest public uploads on the Analytics page, newest first: each one's lifetime
 * views (with a bar against the most viewed in the list), views per day since it went public,
 * likes and comments. Titles open the video on YouTube in a new tab.
 */
import Image from 'next/image';
import {Film} from 'lucide-react';
import {EmptyState} from '@/components/ui/EmptyState';
import {NewTabLink} from '@/components/ui/NewTabLink';
import {FormatBadge} from '@/components/videos/FormatBadge';
import {formatDateTime, formatNumber, formatRelative} from '@/lib/format';
import type {RecentUploadSummary} from '@/types';

/** A count, or a dash when YouTube hides it. */
const countOf = (value: number | null) => (value === null ? '–' : formatNumber(value));

/** Views per day: whole numbers once there are a few, one decimal below ten. */
const rateOf = (value: number | null) =>
  value === null ? '–' : value >= 10 ? formatNumber(Math.round(value)) : value.toFixed(1);

/** The views bar: an SVG sized by attributes, since the CSP blocks inline styles. */
function ViewsBar({share}: {share: number}) {
  return (
    <svg className="views-bar" width="56" height="4" viewBox="0 0 56 4" aria-hidden="true">
      <rect className="views-bar-track" width="56" height="4" rx="2" />
      {share > 0 && (
        <rect className="views-bar-fill" width={Math.max(3, share * 56)} height="4" rx="2" />
      )}
    </svg>
  );
}

export function RecentUploads({videos}: {videos: RecentUploadSummary[]}) {
  if (!videos.length)
    return (
      <EmptyState icon={Film} title="No public uploads yet" text="Published videos show here." />
    );
  return (
    <div className="table-scroll table-fit-wrap">
      <table className="table table-fit">
        <thead>
          <tr>
            <th>Video</th>
            <th className="numeric col-views">Views</th>
            <th className="numeric col-count hide-mobile">Per day</th>
            <th className="numeric col-count col-extra">Likes</th>
            <th className="numeric col-count col-extra">Comments</th>
          </tr>
        </thead>
        <tbody>
          {videos.map(video => (
            <tr key={video.id}>
              <td>
                <div className="recent-video">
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
                    <NewTabLink className="list-title recent-title" href={video.url} iconSize={13}>
                      {video.title || 'Untitled'}
                    </NewTabLink>
                    <span className="list-meta">
                      <span title={formatDateTime(video.time)}>{formatRelative(video.time)}</span>
                      <FormatBadge video={video} />
                    </span>
                  </div>
                </div>
              </td>
              <td className="numeric">
                <span className="recent-views">
                  <strong>{countOf(video.views)}</strong>
                  <ViewsBar share={video.share} />
                </span>
              </td>
              <td className="numeric hide-mobile">{rateOf(video.viewsPerDay)}</td>
              <td className="numeric col-extra">{countOf(video.likes)}</td>
              <td className="numeric col-extra">{countOf(video.comments)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
