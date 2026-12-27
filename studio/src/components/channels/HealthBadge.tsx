/** A channel's state as a colored badge: on track, needs an upload, or unavailable. */
import type {ChannelHealth} from '@/types';

const labels = {
  'on-track': 'On track',
  'needs-upload': 'Needs upload',
  unavailable: 'Can’t reach YouTube',
} as const;

export function HealthBadge({health}: {health: ChannelHealth}) {
  return <span className={`badge badge-${health.state}`}>{labels[health.state]}</span>;
}
