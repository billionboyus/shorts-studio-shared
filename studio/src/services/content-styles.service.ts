/**
 * Content styles: the formats the render kit makes Shorts in, each named after the channel it was
 * learned from. Read from channel-shorts/styles/styles.json (a list of {id, name, kind, from,
 * summary, spec, renderedWith, analysis, outputs}); a style's write-up, analysis folder and output
 * folders must be inside the workspace. Counts the Library finals in each style's output folders,
 * lists the connected channels set to each style, and opens a style's analysis folder in Finder.
 */
import 'server-only';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {eq} from 'drizzle-orm';
import {workspaceRoot} from '@/config/env';
import {db} from '@/db/client';
import {libraryVideos} from '@/db/schema';
import {fail} from '@/lib/errors';
import type {ContentStyleSummary} from '@/types';
import {syncLibrary} from './library.service';
import {allSnapshots, channelSummary} from './uploads.service';
import {styleEntries, styleNames, text} from './media/styles-manifest';
import {isInside, revealInFinder} from './media/workspace-files';

/** The longest write-up shown (a bigger file is cut). */
const SPEC_LIMIT = 200_000;

/** A workspace-relative path as an absolute one, or null when it points outside the workspace. */
function insideWorkspace(relative: string) {
  const root = workspaceRoot();
  const full = path.resolve(root, relative);
  return relative && isInside(root, full) ? full : null;
}

async function readSpec(relative: string) {
  const full = insideWorkspace(relative);
  if (!full) return '';
  const content = await readFile(full, 'utf8').catch(() => '');
  return content.slice(0, SPEC_LIMIT);
}

/** The style's analysis folder (workspace-relative) when it is inside the workspace and exists. */
async function analysisFolder(relative: string) {
  const full = insideWorkspace(relative);
  const facts = full ? await stat(full).catch(() => null) : null;
  return facts?.isDirectory() ? relative : '';
}

/** Every content style in styles.json, in its order. */
export async function contentStyles(): Promise<ContentStyleSummary[]> {
  const entries = await styleEntries();
  if (!entries.length) return [];
  await syncLibrary();
  const finals = await db()
    .select({path: libraryVideos.path})
    .from(libraryVideos)
    .where(eq(libraryVideos.kind, 'final'));
  const channels = (await allSnapshots()).map(channelSummary);
  const styles: ContentStyleSummary[] = [];
  for (const entry of entries) {
    const id = text(entry.id);
    const name = text(entry.name);
    if (!id || !name) continue;
    const outputs = (Array.isArray(entry.outputs) ? entry.outputs : [])
      .map(output => insideWorkspace(text(output)))
      .filter((output): output is string => !!output);
    styles.push({
      id,
      name,
      kind: text(entry.kind),
      from: text(entry.from),
      summary: text(entry.summary),
      specPath: text(entry.spec),
      spec: await readSpec(text(entry.spec)),
      renderedWith: text(entry.renderedWith),
      analysisPath: await analysisFolder(text(entry.analysis)),
      finals: finals.filter(row => outputs.some(output => isInside(output, row.path))).length,
      channels: channels
        .filter(channel => channel.contentStyle === id)
        .map(channel => ({id: channel.id, name: channel.name, picture: channel.picture})),
    });
  }
  return styles;
}

/** Each style's id and name, for choosing a channel's style. */
export async function contentStyleNames() {
  return styleNames();
}

/** Opens the style's analysis folder in Finder; 404 when the style has none. */
export async function revealStyleAnalysis(id: unknown) {
  const entry = (await styleEntries()).find(item => typeof id === 'string' && text(item.id) === id);
  const relative = entry ? await analysisFolder(text(entry.analysis)) : '';
  if (!relative) fail('This style has no analysis folder.', 404);
  await revealInFinder(path.resolve(workspaceRoot(), relative));
  return {ok: true};
}
