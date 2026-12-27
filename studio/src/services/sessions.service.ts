/**
 * Signed-in sessions. The browser holds a random 256-bit token; the database keeps only its
 * SHA-256 as the session id, so a leaked database can't be replayed as a cookie. A session ends
 * after 7 days without use or 30 days after sign-in, whichever comes first. last_seen_at is
 * written at most once an hour to keep page loads cheap.
 */
import 'server-only';
import {and, count, eq, gt, lt, ne, or} from 'drizzle-orm';
import {db} from '@/db/client';
import {sessions, users} from '@/db/schema';
import {randomToken, sha256} from '@/lib/crypto';
import type {OwnerSummary, SessionsSummary} from '@/types';

const day = 24 * 60 * 60 * 1000;
/** How long a session lasts at most (also the cookie's Max-Age). */
export const sessionLifetimeMs = 30 * day;
const idleLimitMs = 7 * day;
const touchEveryMs = 60 * 60 * 1000;

/** A valid session and its owner. */
export type ActiveSession = {sessionId: string; createdAt: string; owner: OwnerSummary};

/** Starts a session for the user; returns the token for the cookie (never stored). */
export async function createSession(userId: string) {
  const token = randomToken();
  const now = Date.now();
  await db()
    .insert(sessions)
    .values({
      id: sha256(token),
      userId,
      lastSeenAt: new Date(now),
      expiresAt: new Date(now + sessionLifetimeMs),
    });
  await pruneExpired(userId);
  return token;
}

/** Deletes the user's sessions that can no longer be used. */
async function pruneExpired(userId: string) {
  const idleSince = new Date(Date.now() - idleLimitMs);
  await db()
    .delete(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        or(lt(sessions.expiresAt, new Date()), lt(sessions.lastSeenAt, idleSince)),
      ),
    );
}

/** The session for a cookie token, or null when it is unknown, idle too long or expired. */
export async function sessionForToken(token: string): Promise<ActiveSession | null> {
  if (!token || token.length > 100) return null;
  const sessionId = sha256(token);
  const now = Date.now();
  const [row] = await db()
    .select({
      createdAt: sessions.createdAt,
      lastSeenAt: sessions.lastSeenAt,
      id: users.id,
      username: users.username,
      passwordChangedAt: users.passwordChangedAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.id, sessionId),
        gt(sessions.expiresAt, new Date(now)),
        gt(sessions.lastSeenAt, new Date(now - idleLimitMs)),
      ),
    );
  if (!row) return null;
  if (now - row.lastSeenAt.getTime() > touchEveryMs) {
    await db()
      .update(sessions)
      .set({lastSeenAt: new Date(now)})
      .where(eq(sessions.id, sessionId));
  }
  return {
    sessionId,
    createdAt: row.createdAt.toISOString(),
    owner: {
      id: row.id,
      username: row.username,
      passwordChangedAt: row.passwordChangedAt.toISOString(),
    },
  };
}

/** Ends one session. */
export async function endSession(sessionId: string) {
  await db().delete(sessions).where(eq(sessions.id, sessionId));
}

/** Ends every session of the user except `keepSessionId`. */
export async function endOtherSessions(userId: string, keepSessionId: string) {
  await db()
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), ne(sessions.id, keepSessionId)));
}

/** How many sessions the user has, and when the current one began. */
export async function sessionsSummary(session: ActiveSession): Promise<SessionsSummary> {
  const now = Date.now();
  const [row] = await db()
    .select({active: count()})
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, session.owner.id),
        gt(sessions.expiresAt, new Date(now)),
        gt(sessions.lastSeenAt, new Date(now - idleLimitMs)),
      ),
    );
  return {active: Number(row?.active ?? 0), currentSince: session.createdAt};
}
