/**
 * The top of a channel's pages: a back button to the channel list beside the channel (picture, name,
 * state, access, handle, subscribers), Open on YouTube, and the tabs between its pages.
 */
import {ExternalLink} from 'lucide-react';
import {formatCount} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {ChannelSummary} from '@/types';
import {AccessBadge} from './AccessBadge';
import {ChannelAvatar} from './ChannelAvatar';
import {ChannelTabs} from './ChannelTabs';
import {HealthBadge} from './HealthBadge';
import {BackButton} from '@/components/ui/BackButton';
import {NewTabLink} from '@/components/ui/NewTabLink';

export function ChannelHeader({channel}: {channel: ChannelSummary}) {
  return (
    <>
      <div className="page-header page-header-tight">
        <div className="channel-header">
          <BackButton href={paths.channels} label="Back to Channels" />
          <ChannelAvatar name={channel.name} picture={channel.picture} size={56} />
          <div className="channel-name">
            <h1 className="page-title truncate">{channel.name}</h1>
            <div className="channel-header-meta">
              <HealthBadge health={channel.health} />
              <AccessBadge access={channel.access} />
              <span>
                {[
                  channel.nickname && channel.title ? channel.title : '',
                  channel.handle,
                  channel.subscribers !== null
                    ? `${formatCount(channel.subscribers)} subscribers`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
        </div>
        <div className="page-header-actions">
          <NewTabLink className="btn btn-secondary" href={channel.url} icon={ExternalLink}>
            Open on YouTube
          </NewTabLink>
        </div>
      </div>
      <ChannelTabs channelId={channel.id} />
    </>
  );
}
