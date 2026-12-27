/**
 * Owner sign-in and password changes. Sign-in is throttled (services/login-throttle.service.ts)
 * and answers the same "Wrong username or password" whether or not the username exists; an
 * unknown username is still checked against a dummy hash so the response takes as long. A hash
 * made with older Argon2 parameters is upgraded after a successful sign-in.
 */
import 'server-only';
import {eq} from 'drizzle-orm';
import {db} from '@/db/client';
import {users} from '@/db/schema';
import {fail} from '@/lib/errors';
import {
  hashPassword,
  needsRehash,
  normalizeUsername,
  passwordLength,
  passwordProblem,
  verifyPassword,
} from '@/lib/shared/passwords.mjs';
import {clearAttempts, reserveAttempt} from './login-throttle.service';
import {createSession, endOtherSessions, type ActiveSession} from './sessions.service';

const wrongCredentials = 'Wrong username or password.';
const file = 'src/services/auth.service.ts';

let dummyHash: Promise<string> | undefined;
/** A hash of a random string, checked when the username is unknown (equal timing). */
function timingHash() {
  dummyHash ??= hashPassword(crypto.randomUUID() + crypto.randomUUID());
  return dummyHash;
}

/** Refuses an attempt while the username is locked, with when to try again. */
async function throttle(username: string) {
  const decision = await reserveAttempt(username);
  if (decision.allowed) return;
  const minutes = Math.max(1, Math.ceil((decision.retryAt.getTime() - Date.now()) / 60000));
  console.warn(`[AUTH] Sign-in rejected - throttled | file: ${file}`);
  fail(`Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`, 429);
}

/** A password field from a request: a string no longer than the hashing limit. */
function readPassword(value: unknown, message: string) {
  if (typeof value !== 'string' || !value || [...value].length > passwordLength.max) fail(message);
  return value;
}

/** Checks the credentials and starts a session; returns the cookie token. */
export async function signIn(input: {username: unknown; password: unknown}) {
  console.info(`[AUTH] Sign-in requested | file: ${file}`);
  const username = normalizeUsername(input.username);
  const password = readPassword(input.password, wrongCredentials);
  if (!username) fail(wrongCredentials, 401);
  await throttle(username);
  const [user] = await db().select().from(users).where(eq(users.username, username));
  const matches = await verifyPassword(user?.passwordHash ?? (await timingHash()), password);
  if (!user || !matches) {
    console.warn(`[AUTH] Sign-in failed - invalid credentials | file: ${file}`);
    fail(wrongCredentials, 401);
  }
  await clearAttempts(username);
  if (needsRehash(user.passwordHash)) {
    await db()
      .update(users)
      .set({passwordHash: await hashPassword(password)})
      .where(eq(users.id, user.id));
  }
  const token = await createSession(user.id);
  console.info(`[AUTH] Sign-in succeeded | file: ${file}`);
  return token;
}

/**
 * Changes the owner's password after checking the current one (throttled like sign-in, so a
 * stolen session can't be used to guess it), then ends every other session.
 */
export async function changePassword(
  session: ActiveSession,
  input: {currentPassword: unknown; newPassword: unknown},
) {
  console.info(`[AUTH] Password change requested | file: ${file}`);
  const current = readPassword(input.currentPassword, 'Enter your current password.');
  const next = readPassword(input.newPassword, 'Enter a new password.');
  const {owner} = session;
  const problem = passwordProblem(next, owner.username);
  if (problem) fail(problem);
  if (next === current) fail('Choose a password different from the current one.');
  await throttle(owner.username);
  const [user] = await db().select().from(users).where(eq(users.id, owner.id));
  if (!user || !(await verifyPassword(user.passwordHash, current))) {
    console.warn(`[AUTH] Password change failed - invalid credentials | file: ${file}`);
    fail('The current password is wrong.', 403);
  }
  await clearAttempts(owner.username);
  await db()
    .update(users)
    .set({passwordHash: await hashPassword(next), passwordChangedAt: new Date()})
    .where(eq(users.id, owner.id));
  await endOtherSessions(owner.id, session.sessionId);
  console.info(`[AUTH] Password change succeeded | file: ${file}`);
}
