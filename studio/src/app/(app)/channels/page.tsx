/** /channels: the connected channels, with their state, rhythm, style and access, and connecting one. */
import {MonitorPlay} from 'lucide-react';
import {ChannelTable} from '@/components/channels/ChannelTable';
import {ConnectChannelButton} from '@/components/channels/ConnectChannelButton';
import {EmptyState} from '@/components/ui/EmptyState';
import {PageHeader} from '@/components/ui/PageHeader';
import {requirePageUser} from '@/lib/auth-guard';
import {contentStyleNames} from '@/services/content-styles.service';
import {allSnapshots, channelSummary} from '@/services/uploads.service';

export default async function ChannelsPage() {
  await requirePageUser();
  const [snapshots, styles] = await Promise.all([allSnapshots(), contentStyleNames()]);
  const channels = snapshots.map(channelSummary);
  return (
    <>
      <PageHeader
        title="Channels"
        description="Every connected channel and how its posting is going."
        actions={<ConnectChannelButton />}
      />
      {channels.length === 0 ? (
        <div className="panel">
          <EmptyState
            large
            icon={MonitorPlay}
            title="No channels yet"
            text="Connect a channel to start tracking it."
          />
        </div>
      ) : (
        <ChannelTable channels={channels} styles={styles} />
      )}
    </>
  );
}
