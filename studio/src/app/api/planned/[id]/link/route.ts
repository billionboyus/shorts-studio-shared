/** POST /api/planned/[id]/link: the signed-in owner. Links a planned video to one of its channel's uploads, or unlinks it (videoId null). */
import {withRoute} from '@/lib/route';
import {linkPlannedVideo} from '@/services/planned-videos.service';

export const POST = withRoute({access: 'user', json: true}, ({params, body}) =>
  linkPlannedVideo(params.id, body.videoId),
);
