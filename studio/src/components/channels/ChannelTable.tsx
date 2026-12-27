/**
 * Every connected channel as a table row: who it is (and its content style), rhythm, what is scheduled, its access and
 * state. Fixed column widths: the channel takes the free space, figures sit in narrow right-aligned
 * columns, and a chevron marks the row as a link to the channel's page.
 */
import Link from 'next/link';
import {ChevronRight} from 'lucide-react';
import {formatPerDay, formatCount, formatRate, formatRelative} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {ChannelSummary, StyleName} from '@/types';
import {AccessBadge} from './AccessBadge';
import {ChannelAvatar} from './ChannelAvatar';
import {HealthBadge} from './HealthBadge';

export function ChannelTable({
  channels,
  styles,
}: {
  channels: ChannelSummary[];
  styles: StyleName[];
}) {
  const styleName = (id: string) => styles.find(style => style.id === id)?.name ?? '';
  return (
    <div className="panel">
      <table className="table channel-table">
        <thead>
          <tr>
            <th>Channel</th>
            <th className="hide-mobile col-rhythm">Rhythm</th>
            <th className="hide-mobile col-num">Per day</th>
            <th className="hide-mobile col-num">Scheduled</th>
            <th className="hide-mobile col-last">Last published</th>
            <th className="hide-mobile col-badge">Access</th>
            <th className="col-status">Status</th>
            <th className="col-go" aria-label="Open" />
          </tr>
        </thead>
        <tbody>
          {channels.map(channel => {
            const {health} = channel;
            const live = health.state !== 'unavailable';
            return (
              <tr key={channel.id} className="table-row-link">
                <td>
                  <div className="table-channel">
                    <ChannelAvatar name={channel.name} picture={channel.picture} size={32} />
                    <div className="channel-name">
                      <Link className="table-link truncate" href={paths.channel(channel.id)}>
                        <strong>{channel.name}</strong>
                      </Link>
                      <span className="muted truncate">
                        {[
                          channel.handle,
                          channel.subscribers !== null
                            ? `${formatCount(channel.subscribers)} subscribers`
                            : '',
                          styleName(channel.contentStyle),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="hide-mobile muted col-rhythm">
                  {formatPerDay(channel.videosPerDay)}
                </td>
                <td className="hide-mobile tabular col-num">
                  {channel.activity
                    ? `${channel.activity.partial ? '≥ ' : ''}${formatRate(channel.activity.perDay)}`
                    : '—'}
                </td>
                <td className="hide-mobile tabular col-num">
                  {live ? health.scheduledCount : '—'}
                </td>
                <td className="hide-mobile muted col-last">
                  {live && health.lastPublished ? formatRelative(health.lastPublished.time) : '—'}
                </td>
                <td className="hide-mobile">
                  <AccessBadge access={channel.access} />
                </td>
                <td>
                  <HealthBadge health={health} />
                </td>
                <td className="col-go">
                  <ChevronRight size={16} aria-hidden="true" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
