/**
 * AES-256-GCM for secrets at rest, shared by the app (lib/crypto.ts) and scripts. A value is
 * stored as "<iv>.<ciphertext>" (base64) and bound to a scope (additional data), so a ciphertext
 * copied to another row does not decrypt. Moments uses the same format, which is how the import
 * script can read its tokens with Moments' key.
 */

const bytes = text => Uint8Array.from(atob(text), char => char.charCodeAt(0));
const base64 = data => btoa(String.fromCharCode(...data));

/**
 * @param {string} keyBase64 a base64 32-byte key
 */
function importKey(keyBase64) {
  const raw = bytes(keyBase64);
  if (raw.length !== 32) throw new Error('The token encryption key must be 32 bytes (base64).');
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/**
 * The value as JSON, encrypted for `scope` with the key.
 * @param {unknown} value
 * @param {string} scope
 * @param {string} keyBase64
 * @returns {Promise<string>}
 */
export async function encryptWith(value, scope, keyBase64) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(scope)},
    await importKey(keyBase64),
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return base64(iv) + '.' + base64(new Uint8Array(cipher));
}

/**
 * The value encrypted by `encryptWith` for the same scope and key. Throws if it was changed or moved.
 * @param {string} value
 * @param {string} scope
 * @param {string} keyBase64
 * @returns {Promise<unknown>}
 */
export async function decryptWith(value, scope, keyBase64) {
  const [iv, cipher] = value.split('.');
  const plain = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: bytes(iv), additionalData: new TextEncoder().encode(scope)},
    await importKey(keyBase64),
    bytes(cipher),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
