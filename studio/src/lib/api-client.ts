/**
 * The browser's one way to call the API: `apiRequest` sends JSON to /api/<path> with the session
 * cookie (same origin), and throws the API's `{error}` message on failure as an ApiError that keeps
 * the HTTP status (401: the session has ended).
 */

/** A failed API call: the API's message, and its HTTP status. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type ApiRequest = {
  /** The JSON body. Without one the request is a GET. */
  body?: unknown;
  signal?: AbortSignal;
};

export async function apiRequest<T = unknown>(path: string, request: ApiRequest = {}): Promise<T> {
  const {body, signal} = request;
  const response = await fetch('/api/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    signal,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : {'Content-Type': 'application/json'},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => ({}))) as {error?: string};
    throw new ApiError(failure.error || 'Request failed', response.status);
  }
  return (await response.json()) as T;
}
