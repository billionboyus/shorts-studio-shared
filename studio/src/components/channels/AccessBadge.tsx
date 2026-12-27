/**
 * How much Studio's grant for a channel allows: full access (reads and takes uploads from the
 * Library) or read-only (an older grant; reconnecting gives full access).
 */
import type {ChannelSummary} from '@/types';

export function AccessBadge({access}: {access: ChannelSummary['access']}) {
  return access === 'full' ? (
    <span className="badge badge-full" title="Studio can upload to this channel">
      Full access
    </span>
  ) : (
    <span className="badge" title="Read-only: connect the channel again to upload">
      Read-only
    </span>
  );
}
