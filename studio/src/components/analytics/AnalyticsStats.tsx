/** The range's headline numbers, each with its change against the period just before. */
import {Clock, Eye, Heart, Timer, UserPlus} from 'lucide-react';
import {StatTile} from '@/components/ui/StatTile';
import {formatChange, formatDuration, formatHours, formatNumber, formatSigned} from '@/lib/format';
import type {AnalyticsTotals} from '@/types';

/** The change badge for one figure. */
function changeOf(current: number, previous: number, range: number) {
  const direction: 'up' | 'down' | 'flat' =
    current > previous ? 'up' : current < previous ? 'down' : 'flat';
  return {text: formatChange(current, previous), direction, label: `vs previous ${range} days`};
}

export function AnalyticsStats({
  totals,
  previous,
  range,
}: {
  totals: AnalyticsTotals;
  previous: AnalyticsTotals;
  range: number;
}) {
  const shortsShare =
    totals.shortsViews !== null && totals.views
      ? `${Math.round((totals.shortsViews / totals.views) * 100)}% from Shorts`
      : undefined;
  return (
    <div className="stats stats-5">
      <StatTile
        icon={Eye}
        label="Views"
        value={formatNumber(totals.views)}
        change={changeOf(totals.views, previous.views, range)}
        hint={shortsShare}
      />
      <StatTile
        icon={Clock}
        label="Watch time (hours)"
        value={formatHours(totals.watchHours)}
        change={changeOf(totals.watchHours, previous.watchHours, range)}
      />
      <StatTile
        icon={Timer}
        label="Avg. view duration"
        value={formatDuration(totals.averageViewDuration)}
        change={changeOf(totals.averageViewDuration, previous.averageViewDuration, range)}
      />
      <StatTile
        icon={UserPlus}
        label="Subscribers"
        value={formatSigned(totals.netSubscribers)}
        change={changeOf(totals.netSubscribers, previous.netSubscribers, range)}
      />
      <StatTile
        icon={Heart}
        label="Likes"
        value={formatNumber(totals.likes)}
        change={changeOf(totals.likes, previous.likes, range)}
      />
    </div>
  );
}
