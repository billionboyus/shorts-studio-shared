/**
 * POST /api/library/videos: the signed-in owner. One action on one or more videos
 * ({ids, action, bucketId?, channel?}): bucket, archive, restore, posted, unposted, final,
 * preview or trash.
 */
import {withRoute} from '@/lib/route';
import {updateVideos} from '@/services/library.service';

export const POST = withRoute({access: 'user', json: true}, ({body}) =>
  updateVideos({
    ids: body.ids,
    action: body.action,
    bucketId: body.bucketId,
    channel: body.channel,
  }),
);
