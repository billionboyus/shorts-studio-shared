/**
 * POST /api/library/[id]/delete-upload: the signed-in owner. Deletes a still-scheduled video Studio
 * uploaded from YouTube, for good; the file stays in the Library. Returns {videoId}.
 */
import {withRoute} from '@/lib/route';
import {deleteFromYouTube} from '@/services/youtube-upload.service';

export const POST = withRoute({access: 'user', json: true}, ({params}) =>
  deleteFromYouTube(params.id),
);
