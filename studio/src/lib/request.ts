/**
 * Reads a request's JSON body as an object, enforcing the size limit while it streams (a
 * Content-Length header alone is not trustworthy). Used by withRoute (lib/route.ts).
 */
import 'server-only';
import {fail} from '@/lib/errors';
import {isRecord, type JsonObject} from '@/lib/validation';

/** Enforce the limit while streaming; Content-Length alone is not trustworthy. */
export async function readJson(request: Request, limit = 2_000_000): Promise<JsonObject> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    fail('Send JSON content', 415);
  const reader = request.body?.getReader();
  if (!reader) fail('Missing request body');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        fail('Request is too large', 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    fail('Invalid JSON');
  }
  if (!isRecord(value)) fail('Send a JSON object');
  return value;
}
