/** POST /api/library/reveal: the signed-in owner. Shows videos ({ids}) in Finder. */
import {withRoute} from '@/lib/route';
import {revealVideos} from '@/services/library.service';

export const POST = withRoute({access: 'user', json: true}, ({body}) => revealVideos(body.ids));
