/**
 * Upload activity for one channel or all of them: videos per day over the last week, Shorts and
 * long-form counts, and the chart of the last 7 and next 7 days.
 */
import {Panel} from '@/components/ui/Panel';
import {formatRate} from '@/lib/format';
import type {UploadActivity} from '@/types';
import {ActivityChart} from './ActivityChart';

export function ActivityPanel({
  activity,
  description,
  wide = false,
}: {
  activity: UploadActivity;
  description: string;
  /** Shown across the full page width. */
  wide?: boolean;
}) {
  const scheduled = activity.days
    .filter(entry => entry.upcoming)
    .reduce((total, entry) => total + entry.shorts + entry.long, 0);
  const atLeast = activity.partial ? 'at least ' : '';
  return (
    <Panel title="Upload activity" description={description}>
      <p className="activity-summary">
        <span>
          <strong>
            {atLeast}
            {formatRate(activity.perDay)}
          </strong>{' '}
          per day (last 7 days)
        </span>
        <span>
          <strong>{activity.shorts}</strong> Shorts · <strong>{activity.long}</strong> long-form
          published
        </span>
        <span>
          <strong>{scheduled}</strong> scheduled for the next 7 days
        </span>
      </p>
      <ActivityChart days={activity.days} wide={wide} />
    </Panel>
  );
}
