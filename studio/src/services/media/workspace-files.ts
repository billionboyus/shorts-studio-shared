/**
 * The workspace's rendered videos on disk: which folders hold finals and previews, walking them,
 * checking a path stays inside the workspace, and the file moves the Library offers (to the Trash,
 * shown in Finder, gathered as hard links). Only talks to the file system; no database.
 */
import 'server-only';
import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {copyFile, link, mkdir, readdir, rename, rm, stat, unlink} from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {trashDir, workspaceRoot} from '@/config/env';

const run = promisify(execFile);

/** Folders (relative to the workspace) whose videos are finals. */
export const FINAL_FOLDERS = ['channel-shorts/out', 'channel-shorts/reviews'];
/** Folders whose videos are drafts, work files and sources: the Previews page. */
export const PREVIEW_FOLDERS = ['channel-shorts/videos'];

const VIDEO = /\.(mp4|mov|m4v|webm)$/i;
/** File names that mark a draft even inside a finals folder. */
const DRAFT = /(_preview|_960|[-_]workprint|[-_]draft|[-_]wip)\.[a-z0-9]+$/i;
/** Smaller files are test clips, not renders. */
export const MIN_SIZE = 1024 * 1024;
/** A render shows up once its file has stopped changing for this long. */
export const SETTLE_MS = 10_000;

/** Folder names never walked (caches, rejected cuts, dependencies). */
const SKIP = new Set(['node_modules', '.git', 'rejected', 'dropped']);

export type FoundFile = {path: string; kind: 'final' | 'preview'};

/** True when `file` is inside `root` (and not `root` itself). */
export function isInside(root: string, file: string) {
  const rel = path.relative(root, path.resolve(file));
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** True when the Library may read or move `file`: inside one of the workspace's video folders. */
export function isLibraryPath(file: string) {
  const root = workspaceRoot();
  return [...FINAL_FOLDERS, ...PREVIEW_FOLDERS].some(dir => isInside(path.join(root, dir), file));
}

/** The folder of `file` relative to the workspace, for display. */
export function workspaceFolder(file: string) {
  return path.relative(workspaceRoot(), path.dirname(file)) || '.';
}

async function walk(dir: string, out: string[]) {
  const entries = await readdir(dir, {withFileTypes: true}).catch(() => []);
  for (const entry of entries) {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else if (entry.isFile() && VIDEO.test(entry.name)) out.push(full);
  }
}

/** Every video file in the finals and previews folders, with the kind its place suggests. */
export async function findVideoFiles(): Promise<FoundFile[]> {
  const root = workspaceRoot();
  const found: FoundFile[] = [];
  for (const [folders, kind] of [
    [FINAL_FOLDERS, 'final'],
    [PREVIEW_FOLDERS, 'preview'],
  ] as const) {
    for (const dir of folders) {
      const files: string[] = [];
      await walk(path.join(root, dir), files);
      for (const file of files) found.push({path: file, kind: DRAFT.test(file) ? 'preview' : kind});
    }
  }
  return found;
}

/** The file's size, write time and device/inode identity, or null when it is gone. */
export async function fileFacts(file: string) {
  const facts = await stat(file).catch(() => null);
  if (!facts?.isFile()) return null;
  return {
    size: facts.size,
    mtimeMs: Math.round(facts.mtimeMs),
    identity: `${facts.dev}/${facts.ino}`,
  };
}

/** A free name for `name` in `dir` ("clip.mp4", then "clip 2.mp4", ...). */
function freeName(dir: string, name: string) {
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  for (let n = 1; ; n++) {
    const candidate = path.join(dir, n === 1 ? name : `${base} ${n}${ext}`);
    if (!existsSync(candidate)) return candidate;
  }
}

/** Moves a file to the Trash (reversible in Finder). Falls back to copy + delete across disks. */
export async function moveToTrash(file: string) {
  const dir = trashDir();
  await mkdir(dir, {recursive: true});
  const target = freeName(dir, path.basename(file));
  try {
    await rename(file, target);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EXDEV') throw error;
    await copyFile(file, target);
    await unlink(file);
  }
}

/** Opens Finder with the file selected (macOS). */
export async function revealInFinder(file: string) {
  await run('open', ['-R', file]);
}

/**
 * Refills `dir` with hard links to `files` (the same files, no extra space) and opens it in
 * Finder, so several videos can be selected there together for AirDrop or copying.
 */
export async function gatherInFolder(dir: string, files: string[]) {
  await rm(dir, {recursive: true, force: true});
  await mkdir(dir, {recursive: true});
  for (const file of files) {
    const target = freeName(dir, path.basename(file));
    await link(file, target).catch(() => copyFile(file, target));
  }
  await run('open', [dir]);
}
