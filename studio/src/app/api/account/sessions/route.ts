/** POST /api/account/sessions: the signed-in owner. Ends every session except this one. */
import {withRoute} from '@/lib/route';
import {endOtherSessions} from '@/services/sessions.service';

export const POST = withRoute({access: 'user'}, async ({session}) => {
  await endOtherSessions(session.owner.id, session.sessionId);
  console.info('[AUTH] Other sessions ended | file: src/app/api/account/sessions/route.ts');
  return {ok: true};
});
