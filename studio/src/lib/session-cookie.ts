/**
 * The session cookie: its name and attributes in one place. HttpOnly (scripts can't read it),
 * SameSite=Lax, path /, and — when the app is served over https — Secure with the __Host- prefix,
 * which the browser only accepts from this exact host. Setting and clearing only work in route
 * handlers (Next.js can't set cookies while a page renders).
 */
import 'server-only';
import {cookies} from 'next/headers';
import {publicOrigin} from '@/config/env';
import {sessionLifetimeMs} from '@/services/sessions.service';

/** True when the app is served over https (PUBLIC_ORIGIN), so the cookie can be Secure. */
function secure() {
  return publicOrigin().startsWith('https://');
}

function cookieName() {
  return secure() ? '__Host-ct_session' : 'ct_session';
}

/** The session token the browser sent, or ''. */
export async function readSessionToken() {
  return (await cookies()).get(cookieName())?.value ?? '';
}

/** Stores a new session token in the browser. */
export async function setSessionCookie(token: string) {
  (await cookies()).set(cookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secure(),
    path: '/',
    maxAge: Math.floor(sessionLifetimeMs / 1000),
  });
}

/** Removes the session token from the browser. */
export async function clearSessionCookie() {
  (await cookies()).set(cookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: secure(),
    path: '/',
    maxAge: 0,
  });
}
