/** Where an upload or a planned video stands, as a colored badge. */
import type {PlannedState} from '@/types';

const labels: Record<PlannedState, string> = {
  scheduled: 'Scheduled',
  published: 'Published',
  unlisted: 'Unlisted',
  private: 'Private',
  linked: 'Uploaded',
  'needs-upload': 'Needs upload',
  overdue: 'Overdue',
};

export function StateBadge({state}: {state: PlannedState}) {
  return <span className={`badge badge-${state}`}>{labels[state]}</span>;
}
