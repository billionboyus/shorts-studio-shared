/** POST /api/channels/connect/poll: the signed-in owner. Asks Google whether the code was confirmed; saves the channel when it was. */
import {withRoute} from '@/lib/route';
import {pollConnect} from '@/services/channel-connect.service';

export const POST = withRoute({access: 'user', json: true}, ({body}) =>
  pollConnect(body.attemptId),
);
