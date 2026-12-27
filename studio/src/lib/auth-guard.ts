/**
 * Who is signed in, checked on every page and API route. The session cookie's token is looked up
 * once per request (React cache). Pages use requirePageUser (signed-out visitors go to sign-in);
 * API routes use requireApiUser (401 without a valid session).
 */
import 'server-only';
import {cache} from 'react';
import {redirect} from 'next/navigation';
import {fail} from './errors';
import {paths} from './paths';
import {readSessionToken} from './session-cookie';
import {sessionForToken} from '@/services/sessions.service';

/** The current request's session, or null (looked up once per request). */
export const currentSession = cache(async () => sessionForToken(await readSessionToken()));

/** The signed-in session for a page, or a redirect to sign-in. */
export async function requirePageUser() {
  const session = await currentSession();
  if (!session) redirect(paths.signIn);
  return session;
}

/** The signed-in session for an API request, or a 401. */
export async function requireApiUser() {
  const session = await currentSession();
  if (!session) {
    console.warn('[AUTH] Session rejected - no valid session | file: src/lib/auth-guard.ts');
    fail('Your session has ended. Sign in again.', 401);
  }
  return session;
}
