/**
 * The database tables (Drizzle, SQLite). Small text records only: the owner, sessions, sign-in
 * throttles, connected channels (their Google tokens are files in .secrets/channels/), pending device sign-ins and
 * the owner's planned videos. No YouTube data is cached: titles, pictures and video lists are
 * fetched live. Times are stored as Unix milliseconds.
 */
import {index, integer, sqliteTable, text} from 'drizzle-orm/sqlite-core';

const time = (name: string) => integer(name, {mode: 'timestamp_ms'});
const createdAt = () =>
  time('created_at')
    .notNull()
    .$defaultFn(() => new Date());
const randomId = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

/** The owner account (created only by `pnpm owner:set`). */
export const users = sqliteTable('users', {
  id: randomId(),
  /** Lowercase sign-in name. */
  username: text('username').notNull().unique(),
  /** Argon2id PHC string. */
  passwordHash: text('password_hash').notNull(),
  passwordChangedAt: time('password_changed_at')
    .notNull()
    .$defaultFn(() => new Date()),
  createdAt: createdAt(),
});

/** Signed-in sessions. `id` is the SHA-256 of the cookie token, never the token itself. */
export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    createdAt: createdAt(),
    lastSeenAt: time('last_seen_at').notNull(),
    /** Absolute end (30 days after sign-in). */
    expiresAt: time('expires_at').notNull(),
  },
  table => [index('sessions_user_idx').on(table.userId)],
);

/** Failed sign-in counters. `key` is the SHA-256 of what is throttled (the username). */
export const loginThrottles = sqliteTable('login_throttles', {
  key: text('key').primaryKey(),
  failures: integer('failures').notNull().default(0),
  lastAttemptAt: time('last_attempt_at').notNull(),
  lockedUntil: time('locked_until'),
});

/** A connected YouTube channel: its id and the owner's settings (its token: lib/secrets.ts). */
export const channels = sqliteTable('channels', {
  id: randomId(),
  /** YouTube's channel id (UC…). One row per YouTube channel. */
  youtubeChannelId: text('youtube_channel_id').notNull().unique(),
  /** The owner's own label; empty means "use the YouTube title". */
  nickname: text('nickname').notNull().default(''),
  /** How many videos the channel should get a day. */
  videosPerDay: integer('videos_per_day').notNull().default(6),
  /** The content style (an id from channel-shorts/styles/styles.json) its Shorts are made in; '' none. */
  contentStyle: text('content_style').notNull().default(''),
  /** The owner's standing instructions for this channel's Shorts (sources, look, wording); '' none. */
  notes: text('notes').notNull().default(''),
  /*
   * The channel's own template settings, on top of its content style's (each empty/null = the
   * style's own): the headline highlight colour (#RRGGBB), the headline font (a file in
   * channel-shorts/fonts), the headline's size and line pitch (layout px, the render spec's
   * caption_size and caption_line_height), where the clip starts and the gap between the headline
   * and the clip (px).
   */
  highlightColor: text('highlight_color').notNull().default(''),
  captionFace: text('caption_face').notNull().default(''),
  captionSize: integer('caption_size'),
  captionLineHeight: integer('caption_line_height'),
  clipTop: integer('clip_top'),
  captionGap: integer('caption_gap'),
  /** The reaction line's look (a COMMENT_LOOKS key in render_cinevault.py); '' = the style's. */
  commentLook: text('comment_look').notNull().default(''),
  /** What the grant allows: "full" (the youtube scope, takes uploads) or "read" (youtube.readonly). */
  access: text('access', {enum: ['read', 'full']})
    .notNull()
    .default('read'),
  createdAt: createdAt(),
});

/** A device sign-in in progress (Google's TV flow). The device code is encrypted. */
export const deviceSignIns = sqliteTable('device_sign_ins', {
  id: randomId(),
  deviceCode: text('device_code').notNull(),
  userCode: text('user_code').notNull(),
  verificationUrl: text('verification_url').notNull(),
  /** Seconds Google asks between polls. */
  interval: integer('interval').notNull(),
  /** When the owner may poll again (Google's interval, longer after slow_down). */
  nextPollAt: time('next_poll_at').notNull(),
  expiresAt: time('expires_at').notNull(),
  createdAt: createdAt(),
});

/** A video the owner plans to upload to a channel; linked to its YouTube video once uploaded. */
export const plannedVideos = sqliteTable(
  'planned_videos',
  {
    id: randomId(),
    channelId: text('channel_id')
      .notNull()
      .references(() => channels.id, {onDelete: 'cascade'}),
    title: text('title').notNull(),
    /** The day it should go out, YYYY-MM-DD. */
    targetDate: text('target_date').notNull(),
    /** The YouTube video id once linked; null while it still needs an upload. */
    youtubeVideoId: text('youtube_video_id'),
    createdAt: createdAt(),
  },
  table => [index('planned_videos_channel_idx').on(table.channelId)],
);

/** A Library bucket: the owner's label for sorting videos (e.g. one per channel). No file moves. */
export const libraryBuckets = sqliteTable('library_buckets', {
  id: randomId(),
  name: text('name').notNull().unique(),
  /** The channel this bucket's videos are meant for (optional). */
  channelId: text('channel_id').references(() => channels.id, {onDelete: 'set null'}),
  createdAt: createdAt(),
});

/**
 * A rendered video found in the workspace (channel-shorts/), with the owner's flags. The file stays
 * on disk; this row holds its path, what ffprobe measured, and the owner's bucket, archive and
 * posting records. `identity` (device/inode) lets a moved file keep its row.
 */
export const libraryVideos = sqliteTable(
  'library_videos',
  {
    id: randomId(),
    path: text('path').notNull().unique(),
    identity: text('identity').notNull(),
    /** "final": goes in the Library; "preview": a draft, work file or review render. */
    kind: text('kind', {enum: ['final', 'preview']}).notNull(),
    /** True when the owner set `kind` by hand (the scan then keeps it). */
    kindLocked: integer('kind_locked', {mode: 'boolean'}).notNull().default(false),
    bucketId: text('bucket_id').references(() => libraryBuckets.id, {onDelete: 'set null'}),
    archived: integer('archived', {mode: 'boolean'}).notNull().default(false),
    /** Where the owner says they posted it by hand (a channel name), and when. */
    postedChannel: text('posted_channel'),
    postedAt: time('posted_at'),
    /** Set when Studio uploaded it: the YouTube video id, the channel, when, and its go-live time. */
    youtubeVideoId: text('youtube_video_id'),
    uploadedChannelId: text('uploaded_channel_id'),
    uploadedAt: time('uploaded_at'),
    publishAt: time('publish_at'),
    size: integer('size').notNull(),
    mtimeMs: integer('mtime_ms').notNull(),
    /** Seconds and pixels from ffprobe; null when the file could not be read. */
    duration: integer('duration'),
    width: integer('width'),
    height: integer('height'),
    createdAt: createdAt(),
  },
  table => [index('library_videos_identity_idx').on(table.identity)],
);
