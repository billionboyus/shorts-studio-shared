/** A channel on the overview: who it is, whether it needs an upload, and what is lined up. */
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {formatPerDay, formatCount, formatDateTime, formatRate, formatRelative} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {ChannelSummary} from '@/types';
import {ChannelAvatar} from './ChannelAvatar';
import {HealthBadge} from './HealthBadge';

export function ChannelCard({channel, waiting}: {channel: ChannelSummary; waiting: number}) {
  const {health} = channel;
  return (
    <Link href={paths.channel(channel.id)} className="channel-card">
      <div className="channel-card-head">
        <ChannelAvatar name={channel.name} picture={channel.picture} />
        <div className="channel-name">
          <strong className="truncate">{channel.name}</strong>
          <span className="muted truncate">
            {[
              channel.handle,
              channel.subscribers !== null ? `${formatCount(channel.subscribers)} subscribers` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        <HealthBadge health={health} />
      </div>
      {health.state === 'unavailable' ? (
        <p className="channel-card-problem">{health.problem}</p>
      ) : (
        <dl className="channel-facts">
          <div>
            <dt>Scheduled</dt>
            <dd>{health.scheduledCount}</dd>
          </div>
          <div>
            <dt>Next goes live</dt>
            <dd>{health.nextScheduled ? formatRelative(health.nextScheduled.time) : '—'}</dd>
          </div>
          <div>
            <dt>Last published</dt>
            <dd>{health.lastPublished ? formatRelative(health.lastPublished.time) : 'Never'}</dd>
          </div>
          <div>
            <dt>Next due</dt>
            <dd title={health.nextDue ? formatDateTime(health.nextDue) : undefined}>
              {health.nextDue ? formatRelative(health.nextDue) : 'Now'}
            </dd>
          </div>
          {channel.activity && (
            <>
              <div>
                <dt>Uploads per day</dt>
                <dd>
                  {channel.activity.partial && '≥ '}
                  {formatRate(channel.activity.perDay)}
                </dd>
              </div>
              <div>
                <dt>Last 7 days</dt>
                <dd>
                  {channel.activity.shorts} Shorts · {channel.activity.long} long
                </dd>
              </div>
            </>
          )}
        </dl>
      )}
      <div className="channel-card-foot">
        <span>
          {formatPerDay(channel.videosPerDay)}
          {waiting > 0 && ` · ${waiting} planned waiting`}
        </span>
        <ArrowRight size={14} aria-hidden="true" />
      </div>
    </Link>
  );
}
