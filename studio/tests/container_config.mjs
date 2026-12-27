/** Container settings (scripts/container/config.mjs): production needs an https PUBLIC_ORIGIN and a 32-byte token key. */
import assert from 'node:assert/strict';
import {checkSettings, containerConfig} from '../scripts/container/config.mjs';

const good = {
  PUBLIC_ORIGIN: 'https://tracker.example',
  TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
};
checkSettings(good);
assert.deepEqual(containerConfig(good), {origin: 'https://tracker.example', port: 3000});
assert.throws(() => checkSettings({...good, TOKEN_ENCRYPTION_KEY: ''}), /TOKEN_ENCRYPTION_KEY/);
assert.throws(() => checkSettings({...good, TOKEN_ENCRYPTION_KEY: 'c2hvcnQ='}), /32 bytes/);
assert.throws(() => checkSettings({...good, PUBLIC_ORIGIN: 'http://tracker.example'}), /https/);
assert.throws(
  () => checkSettings({...good, PUBLIC_ORIGIN: 'https://tracker.example/app'}),
  /origin/,
);
process.stdout.write('container_config: all checks passed\n');
