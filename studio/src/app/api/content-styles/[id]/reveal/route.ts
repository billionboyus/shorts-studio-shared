/** POST /api/content-styles/[id]/reveal: the signed-in owner. Opens the style's analysis folder in Finder. */
import {withRoute} from '@/lib/route';
import {revealStyleAnalysis} from '@/services/content-styles.service';

export const POST = withRoute({access: 'user'}, ({params}) => revealStyleAnalysis(params.id));
