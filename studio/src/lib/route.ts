/**
 * withRoute: the one wrapper every API route uses. It blocks cross-site writes (every non-GET
 * request must come from the app's own origin, sign-in included), checks the session unless the
 * route is public, reads a JSON body within its size limit, runs the handler, and turns errors
 * into `{error}` responses: an AppError keeps its status and message; anything else is logged
 * without its message and answered with a generic 500.
 */
import 'server-only';
import {publicOrigin} from '@/config/env';
import {requireApiUser} from './auth-guard';
import {errorStatus, fail} from './errors';
import {readJson} from './request';
import type {JsonObject} from './validation';
import type {ActiveSession} from '@/services/sessions.service';

/** Who may call the route. */
type Access = 'public' | 'user';

type Options<A extends Access> = {
  access: A;
  /** Read a JSON object body, up to `bodyLimit` bytes (default 16 KB). */
  json?: boolean;
  bodyLimit?: number;
};

type Base = {
  request: Request;
  /** The route's URL parameters (`[id]` → params.id). */
  params: Record<string, string>;
  /** The JSON object body (empty unless `json` is set); each service validates its fields. */
  body: JsonObject;
};

/** What the handler receives: signed-in routes also get the session. */
export type RouteContext<A extends Access> = Base &
  (A extends 'user' ? {session: ActiveSession} : unknown);

/** A JSON response that is never cached. */
export function json(value: unknown, status = 200) {
  return Response.json(value, {status, headers: {'Cache-Control': 'no-store'}});
}

/** Writes must come from the app's own pages (no cross-site requests, no login CSRF). */
function requireSameOrigin(request: Request) {
  if (['GET', 'HEAD'].includes(request.method)) return;
  const origin = publicOrigin() || new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) fail('Refresh the page and try again.', 403);
}

async function contextFor<A extends Access>(
  request: Request,
  params: Record<string, string>,
  options: Options<A>,
) {
  requireSameOrigin(request);
  const session = options.access === 'user' ? await requireApiUser() : undefined;
  const body = options.json ? await readJson(request, options.bodyLimit ?? 16_000) : {};
  return {request, params, body, session} as unknown as RouteContext<A>;
}

/** Logs an unexpected failure without its message (it may hold request data or query text). */
function logFailure(error: unknown) {
  const name = error instanceof Error ? error.name : typeof error;
  console.error(`[API] Request failed - unexpected error (${name}) | file: src/lib/route.ts`);
}

/** Wraps a route handler; see the file header for what it does. */
export function withRoute<A extends Access>(
  options: Options<A>,
  handler: (context: RouteContext<A>) => Promise<unknown> | unknown,
) {
  return async (request: Request, segment?: {params?: Promise<Record<string, string>>}) => {
    try {
      const params = (await segment?.params) ?? {};
      const result = await handler(await contextFor(request, params, options));
      return result instanceof Response ? result : json(result ?? {ok: true});
    } catch (error) {
      const status = errorStatus(error);
      if (status) return json({error: (error as Error).message}, status);
      logFailure(error);
      return json({error: 'Could not complete this request. Please try again.'}, 500);
    }
  };
}
