/**
 * Sign-in throttling. Every attempt is counted *before* the password is checked, in one atomic
 * statement, so a burst of parallel requests can't all slip in before the first failure is saved.
 * From the fifth counted attempt the key locks for 1, 2, 4, … minutes (at most 15); a successful
 * sign-in clears it, and a key with no attempt for 24 hours starts again from zero. Keys are
 * stored as SHA-256 hashes, so the table holds no usernames.
 */
import 'server-only';
import {eq, sql} from 'drizzle-orm';
import {db} from '@/db/client';
import {loginThrottles} from '@/db/schema';
import {sha256} from '@/lib/crypto';

/** Failures allowed before the first lock. */
const freeAttempts = 5;
const minute = 60_000;
const maxLockMs = 15 * minute;
const resetAfterMs = 24 * 60 * minute;

export type AttemptDecision = {allowed: true} | {allowed: false; retryAt: Date};

/** The stored key for a username. */
function throttleKey(username: string) {
  return sha256('username:' + username);
}

/**
 * Counts one attempt for the username and says whether it may go ahead. The upsert's WHERE skips
 * a locked row, so a locked key is left unchanged and the statement returns no row: that (and
 * only that) refuses the attempt. SQLite runs one write at a time, so parallel attempts can't
 * both pass the same lock.
 */
export async function reserveAttempt(username: string): Promise<AttemptDecision> {
  const key = throttleKey(username);
  const now = Date.now();
  const t = sql.raw('login_throttles');
  const next = sql`CASE WHEN ${t}.last_attempt_at < ${now - resetAfterMs} THEN 1 ELSE ${t}.failures + 1 END`;
  // From the fifth failure: min(15, 2^(n-5)) minutes. The shift is capped at 4 (16 minutes, above
  // the cap) so a huge count can't overflow the 64-bit shift back to a zero-length lock.
  const lock = sql`CASE WHEN ${next} >= ${freeAttempts}
    THEN ${now} + min(${maxLockMs}, (1 << min(${next} - ${freeAttempts}, 4)) * ${minute}) END`;
  const counted = await db().all(sql`
    INSERT INTO login_throttles (key, failures, last_attempt_at, locked_until)
    VALUES (${key}, 1, ${now}, NULL)
    ON CONFLICT (key) DO UPDATE SET
      failures = ${next},
      last_attempt_at = ${now},
      locked_until = ${lock}
    WHERE ${t}.locked_until IS NULL OR ${t}.locked_until <= ${now}
    RETURNING key`);
  if (counted.length) return {allowed: true};
  const [row] = await db()
    .select({lockedUntil: loginThrottles.lockedUntil})
    .from(loginThrottles)
    .where(eq(loginThrottles.key, key));
  return {allowed: false, retryAt: row?.lockedUntil ?? new Date(now)};
}

/** Clears the username's failures after a successful sign-in. */
export async function clearAttempts(username: string) {
  await db()
    .delete(loginThrottles)
    .where(eq(loginThrottles.key, throttleKey(username)));
}
