/**
 * `pnpm test`: runs every tests/*.mjs file in its own Node process and exits non-zero if any of
 * them fails. Each test is a standalone script that throws on failure.
 */
import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const testsDir = path.join(root, 'tests');
const files = readdirSync(testsDir)
  .filter(name => name.endsWith('.mjs') && !name.startsWith('_'))
  .sort();
if (!files.length) throw new Error(`No tests found in ${testsDir}`);

const failed = [];
for (const name of files) {
  console.log(`\n=== tests/${name}`);
  const result = spawnSync(process.execPath, [path.join(testsDir, name)], {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.status !== 0) failed.push(`${name} (${result.signal || `exit ${result.status}`})`);
}
console.log(`\n${files.length - failed.length}/${files.length} test files passed.`);
if (failed.length) {
  console.error(`Failed:\n  ${failed.join('\n  ')}`);
  process.exit(1);
}
