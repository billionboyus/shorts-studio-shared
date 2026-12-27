/** POST /api/planned: the signed-in owner. Adds a planned video to a channel. */
import {withRoute} from '@/lib/route';
import {addPlannedVideo} from '@/services/planned-videos.service';

export const POST = withRoute({access: 'user', json: true}, ({body}) =>
  addPlannedVideo({channelId: body.channelId, title: body.title, targetDate: body.targetDate}),
);
