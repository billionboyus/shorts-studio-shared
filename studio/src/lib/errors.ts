/**
 * AppError: an expected failure with an HTTP status ("Wrong username or password", 401, ...). The API turns
 * it into an `{error}` response with that status; anything else becomes a generic 500.
 */
export class AppError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'AppError';
    this.status = status;
  }
}

/** Throws an AppError: the one way services stop a request with a message for the user. */
export function fail(message: string, status = 400): never {
  throw new AppError(message, status);
}

/**
 * A message that is safe to show or store for a failed step. A database error's message holds the
 * whole query and its parameters, so it becomes `fallback`; other errors keep their message.
 */
export function userMessage(error: unknown, fallback: string) {
  if (!(error instanceof Error)) return fallback;
  if (error.name === 'DrizzleQueryError' || 'query' in error) return fallback;
  return error.message || fallback;
}

/** The HTTP status of an error thrown while handling a request (AppError or status-tagged). */
export function errorStatus(error: unknown) {
  const status = (error as {status?: unknown})?.status;
  return typeof status === 'number' ? status : 0;
}
