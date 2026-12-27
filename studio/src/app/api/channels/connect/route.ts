/** POST /api/channels/connect: the signed-in owner. Starts a full-access Google device sign-in and returns the code to enter. */
import {withRoute} from '@/lib/route';
import {startConnect} from '@/services/channel-connect.service';

export const POST = withRoute({access: 'user'}, () => startConnect());
