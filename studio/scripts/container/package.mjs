/**
 * `pnpm build` second step: makes .next/standalone a complete, self-contained app for the
 * container. Copies the static assets and migrations next to server.js, and bundles the container
 * entry point (server.mjs with its migrations) into container.mjs.
 */
import {cp} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';

const out = new URL('../../.next/standalone/', import.meta.url);
const from = path => new URL(`../../${path}`, import.meta.url);

await cp(from('.next/static'), new URL('.next/static', out), {recursive: true});
if (existsSync(from('public'))) await cp(from('public'), new URL('public', out), {recursive: true});
await cp(from('drizzle'), new URL('drizzle', out), {recursive: true});
await build({
  entryPoints: [new URL('server.mjs', import.meta.url).pathname],
  outfile: new URL('container.mjs', out).pathname,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: {
    js: "import {createRequire} from 'node:module';const require=createRequire(import.meta.url);",
  },
});
console.log('Packaged .next/standalone for the container.');
