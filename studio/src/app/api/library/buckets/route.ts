/** POST /api/library/buckets: the signed-in owner. Adds a bucket ({name, channelId?}). */
import {withRoute} from '@/lib/route';
import {createBucket} from '@/services/library.service';

export const POST = withRoute({access: 'user', json: true}, ({body}) =>
  createBucket({name: body.name, channelId: body.channelId}),
);
