/**
 * POST /api/library/[id]/upload: the signed-in owner. Uploads the video to a full-access channel
 * ({channelId, title, description, tags, privacy, publishAt}); returns {videoId, url}.
 */
import {withRoute} from '@/lib/route';
import {uploadToYouTube} from '@/services/youtube-upload.service';

export const POST = withRoute({access: 'user', json: true}, ({params, body}) =>
  uploadToYouTube(params.id, body),
);
