/**
 * /overview: every channel at a glance (live from YouTube): headline numbers, upload activity per
 * day across channels, each channel's state, the uploads scheduled next, and the planned videos
 * still waiting for an upload.
 */
import {AlertTriangle, CalendarClock, ListTodo, MonitorPlay, TrendingUp} from 'lucide-react';
import {ChannelCard} from '@/components/channels/ChannelCard';
import {ConnectChannelButton} from '@/components/channels/ConnectChannelButton';
import {PlannedList} from '@/components/planned/PlannedList';
import {EmptyState} from '@/components/ui/EmptyState';
import {PageHeader} from '@/components/ui/PageHeader';
import {Panel} from '@/components/ui/Panel';
import {StatTile} from '@/components/ui/StatTile';
import {ActivityPanel} from '@/components/videos/ActivityPanel';
import {UpcomingList} from '@/components/videos/UpcomingList';
import {requirePageUser} from '@/lib/auth-guard';
import {formatRate} from '@/lib/format';
import {plansNeedingUpload} from '@/services/planned-videos.service';
import {
  allSnapshots,
  channelSummary,
  combinedActivity,
  upcomingUploads,
} from '@/services/uploads.service';

export default async function OverviewPage() {
  await requirePageUser();
  const [snapshots, waiting, upcoming] = await Promise.all([
    allSnapshots(),
    plansNeedingUpload(),
    upcomingUploads(),
  ]);
  const channels = snapshots.map(channelSummary);

  if (channels.length === 0)
    return (
      <>
        <PageHeader title="Overview" description="Your channels and what still needs an upload." />
        <div className="panel">
          <EmptyState
            large
            icon={MonitorPlay}
            title="No channels yet"
            text="Connect a YouTube channel to see what’s scheduled and what still needs an upload."
            action={<ConnectChannelButton label="Connect your first channel" />}
          />
        </div>
      </>
    );

  const needing = channels.filter(channel => channel.health.state === 'needs-upload').length;
  const scheduled = channels.reduce(
    (total, channel) =>
      total + (channel.health.state === 'unavailable' ? 0 : channel.health.scheduledCount),
    0,
  );
  const activity = combinedActivity(channels.map(channel => channel.activity));

  return (
    <>
      <PageHeader
        title="Overview"
        description="What’s scheduled across your channels, and what still needs an upload."
        actions={<ConnectChannelButton />}
      />
      <div className="stats">
        <StatTile
          icon={TrendingUp}
          label="Uploads per day"
          value={activity ? `${activity.partial ? '≥ ' : ''}${formatRate(activity.perDay)}` : '—'}
          hint={
            activity
              ? `${activity.shorts} Shorts · ${activity.long} long-form in 7 days`
              : 'YouTube could not be reached'
          }
        />
        <StatTile
          icon={CalendarClock}
          label="Scheduled"
          value={scheduled}
          hint="Private videos with a publish time"
        />
        <StatTile
          icon={AlertTriangle}
          label="Need an upload"
          value={needing}
          tone={needing > 0 ? 'warning' : undefined}
          hint={needing > 0 ? 'Next video due within a day' : 'Every channel is on track'}
        />
        <StatTile
          icon={ListTodo}
          label="Planned, waiting"
          value={waiting.length}
          hint="Planned videos not uploaded yet"
        />
      </div>

      {activity && (
        <div className="section-bottom">
          <ActivityPanel
            wide
            activity={activity}
            description={`Across ${channels.length} channel${channels.length === 1 ? '' : 's'}: published over the last 7 days, scheduled for the next 7.`}
          />
        </div>
      )}

      <section className="channel-grid" aria-label="Channels">
        {channels.map(channel => (
          <ChannelCard
            key={channel.id}
            channel={channel}
            waiting={waiting.filter(plan => plan.channelId === channel.id).length}
          />
        ))}
      </section>

      <div className="grid-overview section-gap">
        <Panel
          title="Upcoming uploads"
          description={`${upcoming.total} scheduled on YouTube, soonest first.`}
          flush
        >
          <UpcomingList uploads={upcoming.uploads} total={upcoming.total} limit={6} />
        </Panel>
        <Panel title="Waiting for an upload" description="Planned videos not on YouTube yet." flush>
          <PlannedList
            planned={waiting}
            showChannel
            empty="Nothing waiting"
            emptyText="Plan videos from a channel’s page to track which still need an upload."
          />
        </Panel>
      </div>
    </>
  );
}
