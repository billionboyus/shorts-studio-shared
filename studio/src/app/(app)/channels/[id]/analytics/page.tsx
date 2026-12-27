/**
 * /channels/[id]/analytics?range=7|28|90: a channel's day-by-day analytics live from YouTube
 * Analytics: headline numbers against the period before and daily views (Shorts and long-form),
 * then the latest public uploads with each one's views (from the channel's live read). When the API is switched off for the channel's Google Cloud project, it
 * says where to turn it on.
 */
import {notFound} from 'next/navigation';
import {BarChart3, ExternalLink, PlugZap} from 'lucide-react';
import {AnalyticsStats} from '@/components/analytics/AnalyticsStats';
import {RangeTabs} from '@/components/analytics/RangeTabs';
import {RecentUploads} from '@/components/analytics/RecentUploads';
import {ViewsChart} from '@/components/analytics/ViewsChart';
import {ChannelHeader} from '@/components/channels/ChannelHeader';
import {EmptyState} from '@/components/ui/EmptyState';
import {Panel} from '@/components/ui/Panel';
import {requirePageUser} from '@/lib/auth-guard';
import {errorStatus} from '@/lib/errors';
import {formatDayLong} from '@/lib/format';
import {channelAnalytics} from '@/services/analytics.service';
import {channelSummary, recentUploads, snapshot} from '@/services/uploads.service';
import {NewTabLink} from '@/components/ui/NewTabLink';

/** The channel's live read and its analytics, or a 404 when it isn't connected. */
async function loadOr404(id: string, range: unknown) {
  try {
    return await Promise.all([snapshot(id), channelAnalytics(id, range)]);
  } catch (error) {
    if (errorStatus(error) === 404) notFound();
    throw error;
  }
}

export default async function ChannelAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{id: string}>;
  searchParams: Promise<{range?: string}>;
}) {
  await requirePageUser();
  const [{id}, {range}] = await Promise.all([params, searchParams]);
  const [live, analytics] = await loadOr404(id, range);
  const channel = channelSummary(live);

  return (
    <>
      <ChannelHeader channel={channel} />
      <div className="analytics-bar">
        <p className="muted small">
          {analytics.state === 'ready'
            ? `${formatDayLong(analytics.startDay)} – ${formatDayLong(analytics.endDay)} · YouTube adds each day 2–3 days late (Pacific time).`
            : 'Day-by-day figures from YouTube Analytics.'}
        </p>
        <RangeTabs channelId={channel.id} range={analytics.range} />
      </div>

      {analytics.state === 'disabled' && (
        <div className="panel">
          <EmptyState
            large
            icon={PlugZap}
            title="Turn on YouTube Analytics"
            text={`The YouTube Analytics API is switched off in Google Cloud project ${analytics.project}, which this channel's access belongs to. Turn it on, wait a minute, then reload this page.`}
            action={
              <NewTabLink
                className="btn btn-primary"
                href={analytics.enableUrl}
                icon={ExternalLink}
              >
                Open Google Cloud
              </NewTabLink>
            }
          />
        </div>
      )}

      {analytics.state === 'unavailable' && (
        <div className="panel">
          <EmptyState
            large
            icon={BarChart3}
            title="Analytics couldn’t load"
            text={analytics.problem}
          />
        </div>
      )}

      {analytics.state === 'ready' && (
        <>
          <AnalyticsStats
            totals={analytics.totals}
            previous={analytics.previous}
            range={analytics.range}
          />
          <div className="stack">
            <Panel
              title="Daily views"
              description={
                analytics.split
                  ? 'Shorts and long-form views each day.'
                  : 'Views each day. YouTube did not split them by Shorts for this channel.'
              }
            >
              <ViewsChart days={analytics.days} split={analytics.split} />
            </Panel>
            <Panel
              title="Recent uploads"
              description="Your latest public videos, newest first. Views are lifetime totals; per day counts from when each went public."
              flush
            >
              <RecentUploads videos={recentUploads(live.youtube?.videos ?? [])} />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
