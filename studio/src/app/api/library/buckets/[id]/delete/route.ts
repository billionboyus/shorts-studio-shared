/** POST /api/library/buckets/[id]/delete: the signed-in owner. Deletes a bucket (not its videos). */
import {withRoute} from '@/lib/route';
import {deleteBucket} from '@/services/library.service';

export const POST = withRoute({access: 'user'}, ({params}) => deleteBucket(params.id));
