/**
 * Owner credentials, shared by the app (services/auth.service.ts) and `pnpm owner:set`
 * (scripts/owner.mjs) so both apply the same rules and hash the same way: Argon2id with OWASP's
 * parameters (19 MiB, 2 passes, 1 lane). Plain JavaScript so the script can import it without a
 * build step.
 */
import {hash, parseOptions, verify} from '@node-rs/argon2';

/** Argon2id (algorithm 2) at OWASP's recommended cost. */
export const argon2Options = {algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1};

export const passwordLength = {min: 12, max: 128};

/**
 * The username, lowercased, or null when it is not 3–32 letters, digits, dots, dashes or
 * underscores.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeUsername(value) {
  if (typeof value !== 'string') return null;
  const username = value.trim().toLowerCase();
  return /^[a-z0-9._-]{3,32}$/.test(username) ? username : null;
}

/**
 * Why a new password is not allowed, or '' when it is. Length is what makes a password strong;
 * the upper limit keeps hashing cheap enough that a huge input can't tie up the server.
 * @param {string} password
 * @param {string} username
 * @returns {string}
 */
export function passwordProblem(password, username) {
  const length = [...password].length;
  if (length < passwordLength.min)
    return `Use at least ${passwordLength.min} characters for the password.`;
  if (length > passwordLength.max)
    return `Use at most ${passwordLength.max} characters for the password.`;
  if (password.toLowerCase().includes(username)) return "The password can't contain the username.";
  return '';
}

/**
 * The Argon2id hash (PHC string) of a password.
 * @param {string} password
 * @returns {Promise<string>}
 */
export function hashPassword(password) {
  return hash(password, argon2Options);
}

/**
 * Whether the password matches the hash. A malformed hash counts as no match.
 * @param {string} passwordHash
 * @param {string} password
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(passwordHash, password) {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/**
 * True when the hash was made with weaker or different parameters than argon2Options, so it
 * should be replaced after the next successful sign-in.
 * @param {string} passwordHash
 * @returns {boolean}
 */
export function needsRehash(passwordHash) {
  try {
    const options = parseOptions(passwordHash);
    return (
      options.algorithm !== argon2Options.algorithm ||
      options.memoryCost !== argon2Options.memoryCost ||
      options.timeCost !== argon2Options.timeCost ||
      options.parallelism !== argon2Options.parallelism
    );
  } catch {
    return true;
  }
}
