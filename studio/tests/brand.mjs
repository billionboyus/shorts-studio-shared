/** The theme's CSS variables (app/globals.css) equal the brand colors (config/brand.ts). */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const css = await readFile(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const brand = await readFile(new URL('../src/config/brand.ts', import.meta.url), 'utf8');
const colors = [...brand.matchAll(/^\s+(\w+): '(#[0-9a-f]{6})',$/gm)];
assert.ok(colors.length > 10, 'brand colors found');
for (const [, name, value] of colors) {
  const variable = '--color-' + name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
  assert.match(css, new RegExp(`${variable}: ${value};`), `${variable} should be ${value}`);
}
process.stdout.write('brand: all checks passed\n');
