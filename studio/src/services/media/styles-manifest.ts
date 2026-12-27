/**
 * The workspace's content styles manifest, channel-shorts/styles/styles.json (a list of {id, name,
 * kind, from, summary, spec, renderedWith, analysis, outputs}), and the fonts the render kit has
 * (channel-shorts/fonts). Only reads files; no database.
 */
import 'server-only';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {workspaceRoot} from '@/config/env';

const file = 'src/services/media/styles-manifest.ts';

export type StyleEntry = {
  id?: unknown;
  name?: unknown;
  kind?: unknown;
  from?: unknown;
  summary?: unknown;
  spec?: unknown;
  renderedWith?: unknown;
  analysis?: unknown;
  outputs?: unknown;
};

export const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** The entries of styles.json; empty when the file is missing or broken. */
export async function styleEntries(): Promise<StyleEntry[]> {
  const manifest = path.join(workspaceRoot(), 'channel-shorts', 'styles', 'styles.json');
  try {
    const parsed = JSON.parse(await readFile(manifest, 'utf8')) as {styles?: unknown};
    return Array.isArray(parsed.styles) ? (parsed.styles as StyleEntry[]) : [];
  } catch {
    console.warn(`[STYLES] Styles read failed - manifest missing or invalid | file: ${file}`);
    return [];
  }
}

/** Each style's id and name, in the manifest's order. */
export async function styleNames(): Promise<{id: string; name: string}[]> {
  return (await styleEntries())
    .map(entry => ({id: text(entry.id), name: text(entry.name)}))
    .filter(style => style.id && style.name);
}

/** The render kit's font files (channel-shorts/fonts/*.ttf), sorted; empty when the folder is missing. */
export async function fontNames(): Promise<string[]> {
  try {
    const names = await readdir(path.join(workspaceRoot(), 'channel-shorts', 'fonts'));
    return names.filter(name => /^[\w.-]+\.ttf$/.test(name)).sort();
  } catch {
    console.warn(`[STYLES] Fonts read failed - folder missing | file: ${file}`);
    return [];
  }
}
