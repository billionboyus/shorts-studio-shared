/** The analytics range switch: last 7, 28 or 90 days, as links (the range is in the URL). */
import Link from 'next/link';
import {paths} from '@/lib/paths';
import type {AnalyticsRange} from '@/types';

const ranges: AnalyticsRange[] = [7, 28, 90];

export function RangeTabs({channelId, range}: {channelId: string; range: AnalyticsRange}) {
  return (
    <nav className="segmented" aria-label="Range">
      {ranges.map(days => (
        <Link
          key={days}
          href={paths.channelAnalytics(channelId, days)}
          className={`segment${days === range ? ' segment-active' : ''}`}
          aria-current={days === range ? 'page' : undefined}
        >
          {days} days
        </Link>
      ))}
    </nav>
  );
}
