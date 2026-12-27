/** GET /api/health: anyone. Says the app is running (the container's health check). */
import {withRoute} from '@/lib/route';

export const GET = withRoute({access: 'public'}, () => ({ok: true}));
