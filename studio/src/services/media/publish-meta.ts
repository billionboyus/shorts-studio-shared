/**
 * A rendered video's publishing details, read from the files the video kits write beside it:
 * a `publish.md` page (title options with "My pick", Description, Tags), or a plan file
 * (plan.json, upload_now.json, spare.json: a list of {file, title, description, tags, video_id,
 * publish_at, source, channel}) whose entry has the video's file name. A `video_id` means the upload happened.
 * `source` (a link or a list of links) is where the footage came from; a publish.md page gives it
 * as links under `## Source`. `channel` (a page's `## Channel` line) names the channel the Short is
 * for: its YouTube channel id, @handle or name, as channel-shorts/channels.json lists them. Every description ends with the channel disclaimer
 * (channel-shorts/disclaimer.txt), added after the hashtags when the description doesn't have it.
 */
import 'server-only';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {workspaceRoot} from '@/config/env';

export type PublishMeta = {
  title: string;
  description: string;
  tags: string[];
  /** The YouTube video id when a plan file records the upload. */
  videoId: string | null;
  publishAt: string | null;
  /** Links to the pages the footage came from (YouTube, TikTok, Instagram…). */
  sources: string[];
  /** The channel the Short is made for (YouTube channel id, @handle or name), or ''. */
  channel: string;
};

const empty: PublishMeta = {
  title: '',
  description: '',
  tags: [],
  videoId: null,
  publishAt: null,
  sources: [],
  channel: '',
};

/** The disclaimer every description ends with ('' when channel-shorts/disclaimer.txt is missing). */
function disclaimer() {
  const file = path.join(workspaceRoot(), 'channel-shorts', 'disclaimer.txt');
  return existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
}

/** The description with the disclaimer at the bottom (after the hashtags), unless it has it. */
export function withDisclaimer(description: string) {
  const text = disclaimer();
  const body = description.trimEnd();
  if (!text || body.includes(text)) return body;
  return body ? `${body}\n\n${text}` : text;
}

/** The http(s) links in a value: a string, a list of strings, or text with links in it. */
function links(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value];
  return values
    .filter(item => typeof item === 'string')
    .flatMap(item => item.match(/https?:\/\/[^\s<>)"'\]]+/g) ?? []);
}

/** The body of the `## <name>…` section, up to the next heading. */
function section(markdown: string, name: string) {
  const match = markdown.match(
    new RegExp(`^##\\s*${name}[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, 'im'),
  );
  return match ? match[1].trim() : '';
}

/** Title (the picked option), description and tags of a publish.md page. */
export function parsePublishMd(markdown: string): PublishMeta {
  const options = section(markdown, 'Title')
    .split('\n')
    .map(line => line.match(/^\s*\d+\.\s*\*{0,2}(.+?)\*{0,2}\s*(\(\d+\s*chars?\))?\s*$/))
    .filter(match => !!match)
    .map(match => match[1].trim());
  const pick = Number(markdown.match(/My pick:\s*\*{0,2}#?(\d+)/i)?.[1] ?? 1);
  const tags = section(markdown, 'Tags')
    .split('\n')
    .filter(line => line.trim() && !line.trim().startsWith('#'))
    .join(',')
    .split(',')
    .map(tag => tag.trim())
    .filter(Boolean);
  return {
    ...empty,
    title: options[pick - 1] || options[0] || '',
    description: section(markdown, 'Description'),
    tags,
    sources: links(section(markdown, 'Sources?')),
    channel:
      section(markdown, 'Channel')
        .split('\n')[0]
        ?.replace(/^[-*]\s*/, '')
        .trim() ?? '',
  };
}

type PlanEntry = {
  file?: unknown;
  title?: unknown;
  description?: unknown;
  tags?: unknown;
  video_id?: unknown;
  publish_at?: unknown;
  source?: unknown;
  channel?: unknown;
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** The entry for `name` in a plan file of `dir`, if any. Later files win (upload_now over plan). */
function fromPlanFiles(dir: string, name: string): PublishMeta | null {
  let found = null as PublishMeta | null;
  const files = readdirSync(dir)
    .filter(file => file.endsWith('.json'))
    .sort();
  for (const file of files) {
    let entries: unknown;
    try {
      entries = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
    } catch {
      continue;
    }
    if (!Array.isArray(entries)) continue;
    const entry = (entries as PlanEntry[]).find(
      item => typeof item?.file === 'string' && path.basename(item.file) === name,
    );
    if (!entry) continue;
    found = {
      title: text(entry.title) || found?.title || '',
      description: text(entry.description) || found?.description || '',
      tags: Array.isArray(entry.tags)
        ? entry.tags.filter(tag => typeof tag === 'string')
        : (found?.tags ?? []),
      videoId: /^[\w-]{11}$/.test(text(entry.video_id))
        ? text(entry.video_id)
        : (found?.videoId ?? null),
      publishAt: text(entry.publish_at) || found?.publishAt || null,
      sources: links(entry.source).length ? links(entry.source) : (found?.sources ?? []),
      channel: text(entry.channel).trim() || found?.channel || '',
    };
  }
  return found;
}

/** The slug of a render: its file name without the extension and a leading "01-" number. */
function slugOf(file: string) {
  return path.basename(file, path.extname(file)).replace(/^\d+[-_]/, '');
}

/** The publishing details of `file`, or empty ones when no page or plan mentions it. */
export function publishMetaFor(file: string): PublishMeta {
  const dir = path.dirname(file);
  const name = path.basename(file);
  const pages = [
    path.join(dir, `${path.basename(file, path.extname(file))}.publish.md`),
    path.join(dir, 'publish.md'),
    path.join(workspaceRoot(), 'channel-shorts', 'videos', slugOf(file), 'publish.md'),
  ];
  const page = pages.find(candidate => existsSync(candidate));
  const fromPage = page ? parsePublishMd(readFileSync(page, 'utf8')) : null;
  let fromPlan: PublishMeta | null = null;
  try {
    fromPlan = fromPlanFiles(dir, name);
  } catch {
    fromPlan = null;
  }
  if (!fromPage && !fromPlan) return empty;
  return {
    title: fromPage?.title || fromPlan?.title || '',
    description: fromPage?.description || fromPlan?.description || '',
    tags: fromPage?.tags.length ? fromPage.tags : (fromPlan?.tags ?? []),
    videoId: fromPlan?.videoId ?? null,
    publishAt: fromPlan?.publishAt ?? null,
    sources: fromPage?.sources.length ? fromPage.sources : (fromPlan?.sources ?? []),
    channel: fromPage?.channel || fromPlan?.channel || '',
  };
}
