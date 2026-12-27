/** GET /api/library/[id]/poster: the signed-in owner. A poster frame (JPEG) of a Library video. */
import {stat} from 'node:fs/promises';
import path from 'node:path';
import {fileResponse} from '@/lib/file-response';
import {withRoute} from '@/lib/route';
import {videoPoster} from '@/services/library.service';

export const GET = withRoute({access: 'user'}, async ({request, params}) => {
  const poster = await videoPoster(params.id);
  const {size} = await stat(poster);
  return fileResponse(request, {path: poster, size, name: path.basename(poster)});
});
