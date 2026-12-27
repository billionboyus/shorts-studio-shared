/**
 * Container settings from the environment: the public origin, the port, and the settings the app
 * cannot start without.
 */
/**
 * PUBLIC_ORIGIN is required: writes are only accepted from it, and it must be https so the
 * session cookie is Secure and __Host- prefixed. TOKEN_ENCRYPTION_KEY encrypts Google tokens.
 */
export const requiredSettings = ['PUBLIC_ORIGIN', 'TOKEN_ENCRYPTION_KEY'];

export function containerConfig(env = process.env) {
  const origin = new URL(env.PUBLIC_ORIGIN || 'http://localhost:3000');
  if (
    !['http:', 'https:'].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  ) {
    throw new Error('PUBLIC_ORIGIN must be an HTTP(S) origin without a path or credentials.');
  }
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  return {origin: origin.origin, port};
}

/** Throws when a required setting is missing, the origin is not https, or the key is not 32 bytes. */
export function checkSettings(env = process.env) {
  for (const key of requiredSettings) {
    if (!env[key]) throw new Error(`Required runtime setting is missing: ${key}`);
  }
  if (!containerConfig(env).origin.startsWith('https://')) {
    throw new Error('PUBLIC_ORIGIN must use https in production (the session cookie is Secure).');
  }
  if (Buffer.from(env.TOKEN_ENCRYPTION_KEY, 'base64').length !== 32) {
    throw new Error('TOKEN_ENCRYPTION_KEY must encode exactly 32 bytes.');
  }
}
