/**
 * POST /api/library/[id]/reschedule: the signed-in owner. Moves a scheduled video Studio uploaded
 * to a new go-live time ({publishAt}); returns {videoId, url, publishAt}.
 */
import {withRoute} from '@/lib/route';
import {rescheduleOnYouTube} from '@/services/youtube-upload.service';

export const POST = withRoute({access: 'user', json: true}, ({params, body}) =>
  rescheduleOnYouTube(params.id, body),
);
