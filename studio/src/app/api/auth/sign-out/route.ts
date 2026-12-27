/** POST /api/auth/sign-out: the signed-in owner. Ends this session and clears the cookie. */
import {withRoute} from '@/lib/route';
import {clearSessionCookie} from '@/lib/session-cookie';
import {endSession} from '@/services/sessions.service';

export const POST = withRoute({access: 'user'}, async ({session}) => {
  await endSession(session.sessionId);
  await clearSessionCookie();
  console.info('[AUTH] Sign-out succeeded | file: src/app/api/auth/sign-out/route.ts');
  return {ok: true};
});
