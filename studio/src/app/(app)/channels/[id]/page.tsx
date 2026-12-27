/**
 * /channels/[id]: one channel: its state and headline numbers, then paired panels: uploads per day
 * beside planned videos (add, link to uploads), scheduled beside recently published, and private
 * uploads, all live from YouTube. Settings have their own tab (settings/page.tsx).
 */
import {notFound} from 'next/navigation';
import {CalendarClock, Clock, EyeOff, TrendingUp, Upload, Video} from 'lucide-react';
import {ChannelHeader} from '@/components/channels/ChannelHeader';
import {AddPlannedForm} from '@/components/planned/AddPlannedForm';
import {PlannedList} from '@/components/planned/PlannedList';
import {Panel} from '@/components/ui/Panel';
import {StatTile} from '@/components/ui/StatTile';
import {ActivityPanel} from '@/components/videos/ActivityPanel';
import {VideoList} from '@/components/videos/VideoList';
import {requirePageUser} from '@/lib/auth-guard';
import {errorStatus} from '@/lib/errors';
import {formatPerDay, formatDateTime, formatRate, formatRelative, localDay} from '@/lib/format';
import {channelDetail} from '@/services/planned-videos.service';

async function detailOr404(id: string) {
  try {
    return await channelDetail(id);
  } catch (error) {
    if (errorStatus(error) === 404) notFound();
    throw error;
  }
}

export default async function ChannelPage({params}: {params: Promise<{id: string}>}) {
  await requirePageUser();
  const {channel, scheduled, published, privateVideos, planned} = await detailOr404(
    (await params).id,
  );
  const {health, activity} = channel;
  const uploads = [...scheduled, ...published, ...privateVideos];

  return (
    <>
      <ChannelHeader channel={channel} />

      {health.state === 'unavailable' ? (
        <p className="form-error">{health.problem}</p>
      ) : (
        <div className="stats">
          <StatTile
            icon={TrendingUp}
            label="Uploads per day"
            value={activity ? `${activity.partial ? '≥ ' : ''}${formatRate(activity.perDay)}` : '—'}
            hint={
              activity ? `${activity.shorts} Shorts · ${activity.long} long in 7 days` : undefined
            }
          />
          <StatTile
            icon={CalendarClock}
            label="Scheduled"
            value={health.scheduledCount}
            hint={
              health.nextScheduled
                ? `Next goes live ${formatRelative(health.nextScheduled.time)}`
                : 'Nothing scheduled'
            }
          />
          <StatTile
            icon={Upload}
            label="Last published"
            small
            value={health.lastPublished ? formatRelative(health.lastPublished.time) : 'Never'}
            hint={health.lastPublished ? formatDateTime(health.lastPublished.time) : undefined}
          />
          <StatTile
            icon={Clock}
            label="Next video due"
            small
            tone={health.state === 'needs-upload' ? 'warning' : undefined}
            value={health.nextDue ? formatRelative(health.nextDue) : 'Now'}
            hint={formatPerDay(channel.videosPerDay)}
          />
        </div>
      )}

      <div className="grid-2 channel-panels">
        {activity && (
          <ActivityPanel
            activity={activity}
            description="Published over the last 7 days, scheduled for the next 7."
          />
        )}
        <Panel
          title="Planned videos"
          description="Plan what goes out when, then link each plan to its upload."
          flush
        >
          <AddPlannedForm channelId={channel.id} defaultDay={localDay()} />
          <PlannedList
            planned={planned}
            uploads={uploads}
            empty="No planned videos yet"
            emptyText="Add one above to track whether it gets uploaded on time."
          />
        </Panel>
        <Panel title={`Scheduled · ${scheduled.length}`} flush>
          <VideoList
            videos={scheduled}
            showState={false}
            emptyIcon={CalendarClock}
            empty="Nothing scheduled"
          />
        </Panel>
        <Panel title="Recently published" flush>
          <VideoList
            videos={published.slice(0, 15)}
            showState={false}
            emptyIcon={Video}
            empty="No public videos yet"
          />
        </Panel>
        {privateVideos.length > 0 && (
          <Panel title="Private and unlisted" flush>
            <VideoList videos={privateVideos} emptyIcon={EyeOff} empty="" />
          </Panel>
        )}
      </div>
    </>
  );
}
