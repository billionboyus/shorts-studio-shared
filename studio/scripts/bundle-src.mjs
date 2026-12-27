/**
 * Bundles app code from src/ (TypeScript, `@/` imports) into an ES module that Node can import,
 * for the tests and for scripts that must run the app's own services (channels:import).
 * `server-only` is stubbed; native and database packages stay external and resolve from
 * node_modules, so the bundle is written inside the project.
 */
import {mkdir, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const root = new URL('../', import.meta.url);

/** Bundles `contents` (an entry module resolved from src/) and imports it. */
export async function importFromSrc(name, contents) {
  const bundle = await build({
    stdin: {contents, resolveDir: new URL('src/', root).pathname, loader: 'ts'},
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    external: ['@node-rs/argon2', '@libsql/client'],
    alias: {'@': new URL('src', root).pathname},
    banner: {
      js: "import {createRequire as __cr} from 'node:module';const require=__cr(import.meta.url);",
    },
    plugins: [
      {
        name: 'server-only',
        setup(b) {
          b.onResolve({filter: /^server-only$/}, () => ({path: 'server-only', namespace: 'stub'}));
          b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: '', loader: 'js'}));
        },
      },
    ],
  });
  const cache = new URL('node_modules/.cache/bundles/', root);
  await mkdir(cache, {recursive: true});
  const file = new URL(`${name}.mjs`, cache);
  await writeFile(file, bundle.outputFiles[0].text);
  return import(pathToFileURL(file.pathname).href);
}
