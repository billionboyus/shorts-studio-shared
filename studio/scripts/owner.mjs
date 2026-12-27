/**
 * `pnpm owner:set`: creates the owner account, or resets its username and password. This is the
 * only way to make or recover the account: the app has no sign-up and no reset email. It asks for
 * the username and password in the terminal (the password is not shown and never passed as an
 * argument, so it stays out of shell history), applies pending migrations, saves the Argon2id
 * hash, and on a reset signs out every session and clears sign-in throttles.
 *
 * Non-interactive use (local testing only): OWNER_USERNAME and OWNER_PASSWORD in the environment.
 */
import {createInterface} from 'node:readline';
import {migrateDatabase, openDatabase} from './database.mjs';
import {hashPassword, normalizeUsername, passwordProblem} from '../src/lib/shared/passwords.mjs';

/** Asks one question; with `hidden`, typed characters are not echoed. */
function ask(question, {hidden = false} = {}) {
  const terminal = createInterface({input: process.stdin, output: process.stdout, terminal: true});
  if (hidden) {
    terminal._writeToOutput = text => {
      if (text.startsWith(question)) terminal.output.write(question);
    };
  }
  return new Promise(resolve =>
    terminal.question(question, answer => {
      terminal.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer);
    }),
  );
}

/** The username and password: from the environment, else asked in the terminal. */
async function credentials() {
  if (process.env.OWNER_USERNAME && process.env.OWNER_PASSWORD) {
    return {name: process.env.OWNER_USERNAME, password: process.env.OWNER_PASSWORD, repeat: null};
  }
  if (!process.stdin.isTTY) throw new Error('Run pnpm owner:set in an interactive terminal.');
  const name = await ask('Username: ');
  const password = await ask('Password (at least 12 characters): ', {hidden: true});
  const repeat = await ask('Repeat the password: ', {hidden: true});
  return {name, password, repeat};
}

const input = await credentials();
const username = normalizeUsername(input.name);
if (!username) throw new Error('Use 3–32 letters, digits, dots, dashes or underscores.');
const problem = passwordProblem(input.password, username);
if (problem) throw new Error(problem);
if (input.repeat !== null && input.repeat !== input.password) {
  throw new Error("The passwords don't match.");
}
const passwordHash = await hashPassword(input.password);

const client = await openDatabase();
try {
  await migrateDatabase(client);
  const {rows} = await client.execute('SELECT id FROM users');
  if (rows.length > 1) throw new Error('More than one account exists; fix the users table first.');
  const now = Date.now();
  if (rows.length) {
    // One write transaction: the new password, and no session or lock from before it survives.
    await client.batch(
      [
        {
          sql: 'UPDATE users SET username=?, password_hash=?, password_changed_at=? WHERE id=?',
          args: [username, passwordHash, now, rows[0].id],
        },
        'DELETE FROM sessions',
        'DELETE FROM login_throttles',
      ],
      'write',
    );
    console.log('Owner updated. Every session was signed out.');
  } else {
    await client.execute({
      sql: 'INSERT INTO users (id, username, password_hash, password_changed_at, created_at) VALUES (?, ?, ?, ?, ?)',
      args: [crypto.randomUUID(), username, passwordHash, now, now],
    });
    console.log('Owner created. You can sign in now.');
  }
} finally {
  client.close();
}
