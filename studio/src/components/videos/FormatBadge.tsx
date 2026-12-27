/**
 * Whether a video is a Short or long-form, as a badge (long-form also shows its length), or that
 * YouTube is still processing it.
 */
import {formatDuration} from '@/lib/format';
import type {VideoSummary} from '@/types';

export function FormatBadge({video}: {video: Pick<VideoSummary, 'format' | 'duration'>}) {
  if (video.format === 'short') return <span className="badge badge-plain badge-short">Short</span>;
  if (video.format === 'processing')
    return <span className="badge badge-plain badge-long">Processing</span>;
  return (
    <span className="badge badge-plain badge-long">
      Long-form{video.duration !== null && ` · ${formatDuration(video.duration)}`}
    </span>
  );
}
