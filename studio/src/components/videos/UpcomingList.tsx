/**
 * Scheduled uploads across every channel as a timeline grouped by day ("Today", "Tomorrow",
 * "Tue, Dec 8"): each upload's time and countdown, thumbnail with its length, title, channel and
 * format. Shows how many more are scheduled beyond the list; with `limit` (the Overview) only the
 * soonest few show, with a link to the full schedule on Uploads. With `libraryIds` (Uploads), the
 * videos Studio uploaded get a Delete from YouTube button. Thumbnails load straight from YouTube
 * (`unoptimized`): a scheduled video's thumbnail link is signed and short-lived, and too slow for
 * the image proxy.
 */
import Image from 'next/image';
import Link from 'next/link';
import {CalendarClock} from 'lucide-react';
import {ChannelAvatar} from '@/components/channels/ChannelAvatar';
import {DeleteUploadButton} from '@/components/uploads/DeleteUploadButton';
import {EmptyState} from '@/components/ui/EmptyState';
import {formatDayLong, formatDuration, formatRelative, formatTime, localDay} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {UpcomingUpload} from '@/types';
import {FormatBadge} from './FormatBadge';
import {NewTabLink} from '@/components/ui/NewTabLink';

/** The heading of a day's group. */
function dayHeading(day: string) {
  const today = localDay();
  const tomorrow = localDay(Date.now() + 86_400_000);
  if (day === today) return {label: 'Today', date: formatDayLong(day)};
  if (day === tomorrow) return {label: 'Tomorrow', date: formatDayLong(day)};
  return {label: formatDayLong(day), date: ''};
}

/** The uploads grouped by local day, in order. */
function byDay(uploads: UpcomingUpload[]) {
  const groups = new Map<string, UpcomingUpload[]>();
  for (const upload of uploads) {
    const day = localDay(upload.time);
    groups.set(day, [...(groups.get(day) ?? []), upload]);
  }
  return [...groups.entries()];
}

export function UpcomingList({
  uploads: all,
  total,
  limit,
  libraryIds = {},
}: {
  uploads: UpcomingUpload[];
  total: number;
  /** Show only the soonest uploads and link to the full schedule. */
  limit?: number;
  /** The Library video behind each scheduled YouTube video Studio can delete, by YouTube id. */
  libraryIds?: Record<string, string>;
}) {
  const uploads = limit ? all.slice(0, limit) : all;
  if (!uploads.length)
    return (
      <EmptyState
        icon={CalendarClock}
        title="Nothing scheduled"
        text="Videos scheduled on YouTube show up here."
      />
    );
  const more = total - uploads.length;
  return (
    <div className="timeline">
      {byDay(uploads).map(([day, items]) => {
        const heading = dayHeading(day);
        return (
          <section key={day} className="timeline-day" aria-label={heading.label}>
            <h3 className="timeline-heading">
              {heading.label}
              {heading.date && <span className="muted"> · {heading.date}</span>}
              <span className="timeline-count">{items.length}</span>
            </h3>
            <ol className="timeline-list">
              {items.map(video => (
                <li key={video.id} className={`timeline-item timeline-${video.format}`}>
                  <div className="timeline-when">
                    <span className="timeline-time">{formatTime(video.time)}</span>
                    <span className="timeline-countdown">{formatRelative(video.time)}</span>
                  </div>
                  <NewTabLink
                    className="timeline-thumb"
                    href={video.url}
                    icon={null}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {video.thumbnail ? (
                      <Image unoptimized src={video.thumbnail} alt="" width={72} height={40} />
                    ) : (
                      <span className="timeline-thumb-empty" />
                    )}
                    {video.duration !== null && (
                      <span className="thumb-duration">{formatDuration(video.duration)}</span>
                    )}
                  </NewTabLink>
                  <div className="list-text">
                    <NewTabLink
                      className="list-title timeline-title"
                      href={video.url}
                      iconSize={13}
                    >
                      {video.title || 'Untitled'}
                    </NewTabLink>
                    <span className="list-meta">
                      <ChannelAvatar
                        name={video.channelName}
                        picture={video.channelPicture}
                        size={18}
                      />
                      <Link className="text-link" href={paths.channel(video.channelId)}>
                        {video.channelName}
                      </Link>
                      <FormatBadge video={video} />
                    </span>
                  </div>
                  {libraryIds[video.id] && (
                    <DeleteUploadButton
                      id={libraryIds[video.id]}
                      title={video.title || 'Untitled'}
                    />
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      {more > 0 && (
        <p className="timeline-more">
          {more} more scheduled
          {limit ? (
            <Link className="text-link" href={paths.uploads}>
              See the full schedule
            </Link>
          ) : (
            ` after ${formatDayLong(localDay(uploads[uploads.length - 1].time))}`
          )}
        </p>
      )}
    </div>
  );
}
