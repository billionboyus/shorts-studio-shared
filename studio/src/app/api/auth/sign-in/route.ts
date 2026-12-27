/** POST /api/auth/sign-in: anyone (same origin only). Checks the owner's credentials and sets the session cookie. */
import {withRoute} from '@/lib/route';
import {setSessionCookie} from '@/lib/session-cookie';
import {signIn} from '@/services/auth.service';

export const POST = withRoute({access: 'public', json: true}, async ({body}) => {
  const token = await signIn({username: body.username, password: body.password});
  await setSessionCookie(token);
  return {ok: true};
});
