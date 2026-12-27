/**
 * channel-shorts/channels.json: the connected channels and the content style each one's Shorts are
 * made in, for the render kit and the shorts skill ("source content for <channel>" picks the
 * channel's style from here, as styles.json describes the styles, and follows the channel's notes). Studio's database stays the
 * source of truth; this file is rewritten whenever a channel is connected, changed or removed.
 * It holds names and ids only, never tokens. A channel YouTube can't be reached for keeps the
 * title and handle the file had before.
 */
import 'server-only';
import {readFile, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {workspaceRoot} from '@/config/env';
import type {ChannelTemplate} from '@/types';
import {disconnectChannel, updateChannel} from './channels.service';
import {styleNames} from './media/styles-manifest';
import {allSnapshots, channelSummary} from './uploads.service';

const file = 'src/services/channel-manifest.service.ts';

/** One channel in channels.json. */
type ManifestChannel = {
  youtubeChannelId: string;
  name: string;
  title: string;
  handle: string;
  /** The content style id from styles.json, or null when none is set. */
  style: string | null;
  styleName: string | null;
  /** How many Shorts to plan for each day. */
  videosPerDay: number;
  /** The owner's standing instructions for this channel's Shorts; '' when there are none. */
  notes: string;
  /**
   * The channel's own template settings, written with the render spec's key names
   * (highlight_color, caption_face, caption_size, caption_line_height, clip_top, caption_gap,
   * comment_look) and only those that are set. The renderer
   * puts them over the style's when a spec names the channel.
   */
  template: Record<string, string | number>;
  access: 'read' | 'full';
};

const manifestPath = () => path.join(workspaceRoot(), 'channel-shorts', 'channels.json');

/** The channels the file lists now, by YouTube channel id (empty when there is no valid file). */
async function previousChannels() {
  try {
    const parsed = JSON.parse(await readFile(manifestPath(), 'utf8')) as {channels?: unknown};
    const list = Array.isArray(parsed.channels) ? (parsed.channels as ManifestChannel[]) : [];
    return new Map(list.map(channel => [channel.youtubeChannelId, channel]));
  } catch {
    return new Map<string, ManifestChannel>();
  }
}

/** The set template settings under the render spec's key names. */
function specKeys(template: ChannelTemplate) {
  const keys: Record<string, string | number> = {};
  if (template.highlightColor) keys.highlight_color = template.highlightColor;
  if (template.captionFace) keys.caption_face = template.captionFace;
  if (template.captionSize !== null) keys.caption_size = template.captionSize;
  if (template.captionLineHeight !== null) keys.caption_line_height = template.captionLineHeight;
  if (template.clipTop !== null) keys.clip_top = template.clipTop;
  if (template.captionGap !== null) keys.caption_gap = template.captionGap;
  if (template.commentLook) keys.comment_look = template.commentLook;
  return keys;
}

/** Rewrites channels.json from the connected channels (in one step, so readers never see half). */
export async function writeChannelManifest() {
  const [snapshots, styles, before] = await Promise.all([
    allSnapshots(),
    styleNames(),
    previousChannels(),
  ]);
  const channels: ManifestChannel[] = snapshots.map(snap => {
    const summary = channelSummary(snap);
    const old = before.get(summary.youtubeChannelId);
    const title = summary.title || old?.title || '';
    const style = styles.find(item => item.id === summary.contentStyle) ?? null;
    return {
      youtubeChannelId: summary.youtubeChannelId,
      name: summary.nickname || title || old?.name || summary.name,
      title,
      handle: summary.handle || old?.handle || '',
      style: style?.id ?? null,
      styleName: style?.name ?? null,
      videosPerDay: summary.videosPerDay,
      notes: summary.notes,
      template: specKeys(summary.template),
      access: summary.access,
    };
  });
  const body = {
    about:
      'Written by Studio (Channels → a channel → Settings). Each channel’s Shorts are made in its style, an id from styles/styles.json, and it posts videosPerDay of them each day. notes holds the owner’s standing instructions for that channel (where its content comes from, wording), which come before the style’s defaults; template holds its own render settings, which render_cinevault.py puts over the style’s when a spec has \"channel\". Edit in Studio, not here.',
    updatedAt: new Date().toISOString(),
    channels,
  };
  const target = manifestPath();
  const temporary = `${target}.${process.pid}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(body, null, 2) + '\n');
    await rename(temporary, target);
  } catch {
    // The setting itself is saved; a missing channel-shorts/ folder only means no file for the kit.
    console.warn(`[CHANNELS] Channel manifest write failed - folder missing | file: ${file}`);
  }
}

/** Saves a channel's settings, then refreshes channels.json. */
export async function saveChannelSettings(
  id: unknown,
  input: {
    nickname: unknown;
    videosPerDay: unknown;
    contentStyle?: unknown;
    notes?: unknown;
    template?: unknown;
  },
) {
  await updateChannel(id, input);
  await writeChannelManifest();
}

/** Removes a channel, then refreshes channels.json. */
export async function removeChannel(id: unknown) {
  await disconnectChannel(id);
  await writeChannelManifest();
}
