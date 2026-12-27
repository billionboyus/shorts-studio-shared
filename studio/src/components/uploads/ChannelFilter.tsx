/**
 * The Uploads page's channel filter: "All channels" and each connected channel with its picture and
 * how many scheduled and posted videos it has, as links (the choice is in the URL, ?channel=<id>).
 */
import Link from 'next/link';
import {ChannelAvatar} from '@/components/channels/ChannelAvatar';
import {paths} from '@/lib/paths';

export type FilterChannel = {id: string; name: string; picture: string; count: number};

export function ChannelFilter({
  channels,
  selected,
  total,
}: {
  channels: FilterChannel[];
  selected: string | null;
  total: number;
}) {
  return (
    <nav className="segmented channel-filter" aria-label="Channel">
      <Link
        href={paths.uploads}
        className={`segment${selected ? '' : ' segment-active'}`}
        aria-current={selected ? undefined : 'page'}
      >
        All channels <span className="segment-count">{total}</span>
      </Link>
      {channels.map(channel => (
        <Link
          key={channel.id}
          href={paths.uploadsFor(channel.id)}
          className={`segment segment-channel${channel.id === selected ? ' segment-active' : ''}`}
          aria-current={channel.id === selected ? 'page' : undefined}
        >
          <ChannelAvatar name={channel.name} picture={channel.picture} size={18} />
          <span className="truncate">{channel.name}</span>
          <span className="segment-count">{channel.count}</span>
        </Link>
      ))}
    </nav>
  );
}
