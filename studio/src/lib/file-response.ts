/**
 * Streams a local file as an HTTP response, honouring a single `Range: bytes=a-b` header so a
 * video element can seek (206 with Content-Range), never cached by shared caches.
 */
import 'server-only';
import {createReadStream} from 'node:fs';
import {Readable} from 'node:stream';

const types: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  jpg: 'image/jpeg',
};

const typeOf = (name: string) =>
  types[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

/** The byte range a `Range` header asks for within `size`, or null for the whole file. */
function rangeOf(header: string | null, size: number) {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end && start < size ? {start, end} : 'invalid';
}

export function fileResponse(request: Request, file: {path: string; size: number; name: string}) {
  const headers = new Headers({
    'Content-Type': typeOf(file.name),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=60',
  });
  const range = rangeOf(request.headers.get('range'), file.size);
  if (range === 'invalid') {
    headers.set('Content-Range', `bytes */${file.size}`);
    return new Response(null, {status: 416, headers});
  }
  const {start, end} = range ?? {start: 0, end: file.size - 1};
  headers.set('Content-Length', String(end - start + 1));
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${file.size}`);
  const stream = Readable.toWeb(createReadStream(file.path, {start, end})) as ReadableStream;
  return new Response(stream, {status: range ? 206 : 200, headers});
}
