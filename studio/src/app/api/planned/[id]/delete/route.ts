/** POST /api/planned/[id]/delete: the signed-in owner. Deletes a planned video. */
import {withRoute} from '@/lib/route';
import {deletePlannedVideo} from '@/services/planned-videos.service';

export const POST = withRoute({access: 'user'}, ({params}) => deletePlannedVideo(params.id));
