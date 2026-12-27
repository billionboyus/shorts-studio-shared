/** POST /api/channels/[id]/disconnect: the signed-in owner. Removes the channel and its planned videos (the Google grant is not revoked). */
import {withRoute} from '@/lib/route';
import {removeChannel} from '@/services/channel-manifest.service';

export const POST = withRoute({access: 'user'}, ({params}) => removeChannel(params.id));
