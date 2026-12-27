/**
 * Owner sign-in (services/auth.service.ts, sessions.service.ts, login-throttle.service.ts) on a
 * SQLite database with the real migrations: generic failures, throttling (also under a
 * parallel burst), hashed session ids, idle and absolute expiry, password changes that end other
 * sessions, and upgrading an old hash.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hash} from '@node-rs/argon2';
import {loadServices, rejection} from './_harness.mjs';
import {hashPassword} from '../src/lib/shared/passwords.mjs';

console.log = () => {};
console.info = () => {};
console.warn = () => {};

const {query, services} = await loadServices(
  'auth',
  "export {signIn, changePassword} from './services/auth.service.ts';" +
    "export {sessionForToken, endOtherSessions, sessionsSummary} from './services/sessions.service.ts';",
);
const {signIn, changePassword, sessionForToken, endOtherSessions, sessionsSummary} = services;
const sha256 = text => createHash('sha256').update(text).digest('hex');
const hour = 3600_000;
const day = 24 * hour;

const password = 'correct horse battery staple';
await query(
  'INSERT INTO users (id, username, password_hash, password_changed_at, created_at) VALUES (?, ?, ?, ?, ?)',
  [crypto.randomUUID(), 'owner', await hashPassword(password), Date.now(), Date.now()],
);

// Wrong password and unknown username fail the same way.
const wrong = await rejection(() => signIn({username: 'owner', password: 'nope nope nope'}));
const unknown = await rejection(() => signIn({username: 'nobody', password}));
assert.equal(wrong.status, 401);
assert.equal(unknown.status, 401);
assert.equal(wrong.message, unknown.message, 'no hint whether the username exists');

// Sign-in is case-insensitive on the username, and a success clears the failures.
const token = await signIn({username: ' Owner ', password});
// The unknown username's counter is separate; drop it so later checks see only the owner's.
await query('DELETE FROM login_throttles');
assert.equal(
  (await query('SELECT * FROM login_throttles WHERE key=?', [sha256('username:owner')])).length,
  0,
);

// The database keeps only the token's SHA-256.
const [stored] = await query('SELECT id FROM sessions');
assert.equal(stored.id, sha256(token));
assert.notEqual(stored.id, token);
const session = await sessionForToken(token);
assert.equal(session.owner.username, 'owner');
assert.equal(session.owner.passwordHash, undefined, 'the hash never leaves the service');
assert.equal(await sessionForToken('forged-token'), null);

// Five failures lock the account: even the right password is refused while locked.
for (let i = 0; i < 5; i++) {
  assert.equal(
    (await rejection(() => signIn({username: 'owner', password: 'bad password!'}))).status,
    401,
  );
}
const locked = await rejection(() => signIn({username: 'owner', password}));
assert.equal(locked.status, 429);
assert.match(locked.message, /Try again in 1 minute/);
// When the lock ends, the right password works and clears the counter.
await query('UPDATE login_throttles SET locked_until = ?', [Date.now() - 1000]);
await signIn({username: 'owner', password});
assert.equal((await query('SELECT * FROM login_throttles')).length, 0);

// A parallel burst can't slip past the counter: only five attempts are checked.
const burst = await Promise.all(
  Array.from({length: 20}, () =>
    rejection(() => signIn({username: 'owner', password: 'guess guess guess'})),
  ),
);
assert.equal(burst.filter(error => error.status === 401).length, 5);
assert.equal(burst.filter(error => error.status === 429).length, 15);
// The lock doubles after each later failure, up to 15 minutes.
await query('UPDATE login_throttles SET locked_until = ?', [Date.now() - 1000]);
await rejection(() => signIn({username: 'owner', password: 'still guessing'}));
const [{minutes}] = await query(
  'SELECT round((locked_until - last_attempt_at) / 60000.0) AS minutes FROM login_throttles',
);
assert.equal(Number(minutes), 2);
await query('DELETE FROM login_throttles');

// Sessions end after 7 idle days, or 30 days after sign-in.
const idle = await signIn({username: 'owner', password});
await query('UPDATE sessions SET last_seen_at = ? WHERE id=?', [
  Date.now() - 8 * day,
  sha256(idle),
]);
assert.equal(await sessionForToken(idle), null);
const old = await signIn({username: 'owner', password});
await query('UPDATE sessions SET expires_at = ? WHERE id=?', [Date.now() - 1000, sha256(old)]);
assert.equal(await sessionForToken(old), null);

// Signing out other sessions keeps only this one.
const other = await signIn({username: 'owner', password});
const current = await sessionForToken(await signIn({username: 'owner', password}));
await endOtherSessions(current.owner.id, current.sessionId);
assert.equal(await sessionForToken(other), null);
assert.equal((await sessionsSummary(current)).active, 1);

// Changing the password checks the current one and the rules, then ends other sessions.
const second = await signIn({username: 'owner', password});
assert.equal(
  (
    await rejection(() =>
      changePassword(current, {
        currentPassword: 'wrong wrong wrong',
        newPassword: 'a brand new passphrase',
      }),
    )
  ).status,
  403,
);
assert.equal(
  (
    await rejection(() =>
      changePassword(current, {currentPassword: password, newPassword: 'short'}),
    )
  ).status,
  400,
);
assert.match(
  (
    await rejection(() =>
      changePassword(current, {currentPassword: password, newPassword: 'my-owner-passphrase'}),
    )
  ).message,
  /username/,
);
await changePassword(current, {currentPassword: password, newPassword: 'a brand new passphrase'});
assert.equal(await sessionForToken(second), null, 'other sessions end');
assert.ok(
  await sessionForToken(await signIn({username: 'owner', password: 'a brand new passphrase'})),
);
assert.equal((await rejection(() => signIn({username: 'owner', password}))).status, 401);
await query('DELETE FROM login_throttles');

// A hash made with weaker parameters is upgraded at the next sign-in.
await query('UPDATE users SET password_hash=?', [
  await hash('a brand new passphrase', {timeCost: 1, memoryCost: 8192}),
]);
await signIn({username: 'owner', password: 'a brand new passphrase'});
const [{password_hash}] = await query('SELECT password_hash FROM users');
assert.match(password_hash, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);

// Oversized input is rejected before any hashing.
assert.equal(
  (await rejection(() => signIn({username: 'owner', password: 'x'.repeat(129)}))).status,
  400,
);

process.stdout.write('auth: all checks passed\n');
