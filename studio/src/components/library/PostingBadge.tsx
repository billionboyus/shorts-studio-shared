/**
 * Where a video stands: Not posted, Posted (to a channel by hand), Scheduled (on YouTube, not live
 * yet) or Uploaded.
 */
import type {LibraryPosting} from '@/types';

export function PostingBadge({posting}: {posting: LibraryPosting}) {
  if (posting.status === 'uploaded' && posting.scheduled)
    return <span className="badge badge-scheduled">Scheduled</span>;
  if (posting.status === 'uploaded') return <span className="badge badge-published">Uploaded</span>;
  if (posting.status === 'posted')
    return (
      <span className="badge badge-linked" title={`Posted to ${posting.channel}`}>
        Posted · {posting.channel}
      </span>
    );
  return <span className="badge badge-plain">Not posted</span>;
}
