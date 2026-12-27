/** GET /api/library/[id]/media: the signed-in owner. Streams a Library video (with seeking). */
import {fileResponse} from '@/lib/file-response';
import {withRoute} from '@/lib/route';
import {videoFile} from '@/services/library.service';

export const GET = withRoute({access: 'user'}, async ({request, params}) =>
  fileResponse(request, await videoFile(params.id)),
);
