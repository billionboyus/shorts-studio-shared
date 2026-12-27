/**
 * Random tokens, hashing and encryption at rest. A session token is 32 random bytes (base64url)
 * stored only as its SHA-256. Google tokens are encrypted with AES-256-GCM under
 * TOKEN_ENCRYPTION_KEY (lib/shared/token-crypto.mjs), each bound to the row it belongs to.
 * Server only.
 */
import 'server-only';
import {createHash, randomBytes} from 'node:crypto';
import {tokenEncryptionKey} from '@/config/env';
import {decryptWith, encryptWith} from './shared/token-crypto.mjs';

/** A new 256-bit random token, base64url. */
export function randomToken() {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 of the text, as hex. */
export function sha256(text: string) {
  return createHash('sha256').update(text).digest('hex');
}

/** The value as JSON, encrypted for `scope`. */
export function encrypt(value: unknown, scope: string) {
  return encryptWith(value, scope, tokenEncryptionKey());
}

/** The value encrypted by `encrypt` for the same scope. Throws if it was changed or moved. */
export async function decrypt<T>(value: string, scope: string): Promise<T> {
  return (await decryptWith(value, scope, tokenEncryptionKey())) as T;
}
