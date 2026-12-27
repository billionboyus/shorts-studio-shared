/** Types shared by services, routes and components. Only safe, serializable data. */

/** The signed-in owner, as pages and components see them (never the password hash). */
export type OwnerSummary = {
  id: string;
  username: string;
  passwordChangedAt: string;
};

/** The owner's sessions, as the settings page shows them (never session ids). */
export type SessionsSummary = {
  /** Signed-in sessions, this one included. */
  active: number;
  /** When this session signed in. */
  currentSince: string;
};

/** A started channel connection: the code the owner enters at Google. */
export type ConnectStart = {
  attemptId: string;
  userCode: string;
  verificationUrl: string;
  /** Seconds between polls. */
  interval: number;
  expiresAt: string;
};

/** One poll of a channel connection. */
export type ConnectPoll =
  {status: 'pending' | 'denied' | 'expired'} | {status: 'connected'; title: string};

/** Where an upload stands on YouTube. */
export type VideoState = 'scheduled' | 'published' | 'unlisted' | 'private';

/** A Short (vertical, up to 3 minutes), a long-form video, or not known yet (still processing). */
export type VideoFormat = 'short' | 'long' | 'processing';

/** An upload, as the app shows it. */
export type VideoSummary = {
  id: string;
  title: string;
  thumbnail: string;
  state: VideoState;
  /** Scheduled: when it goes public. Otherwise: when it was uploaded or published. ISO. */
  time: string;
  url: string;
  format: VideoFormat;
  /** Length in seconds (null while YouTube processes it). */
  duration: number | null;
  /** Lifetime views, likes and comments (null when YouTube hides them or has none yet). */
  views: number | null;
  likes: number | null;
  comments: number | null;
};

/** A public upload on the Analytics page: its counts, views per day since it went up, and its views
 * as a share (0–1) of the best one in the list. */
export type RecentUploadSummary = VideoSummary & {
  viewsPerDay: number | null;
  share: number;
};

/** A scheduled upload with the channel it belongs to (the overview's timeline). */
export type UpcomingUpload = VideoSummary & {
  channelId: string;
  channelName: string;
  channelPicture: string;
};

/** Whether the channel has videos lined up for its posting rhythm. */
export type ChannelHealth =
  | {
      state: 'on-track' | 'needs-upload';
      /** The next moment a new video is due (ISO), or null when the channel has none yet. */
      nextDue: string | null;
      nextScheduled: VideoSummary | null;
      scheduledCount: number;
      lastPublished: VideoSummary | null;
    }
  | {state: 'unavailable'; problem: string};

/** Videos that went (or go) public on one day, by format. */
export type DayCount = {
  /** YYYY-MM-DD */
  day: string;
  shorts: number;
  long: number;
  /** A future day: the counts are scheduled videos. */
  upcoming: boolean;
};

/** How much a channel (or every channel) puts out: the past week and the week scheduled ahead. */
export type UploadActivity = {
  /** Videos made public per day over the last 7 days. */
  perDay: number;
  /** Shorts and long-form videos made public in the last 7 days. */
  shorts: number;
  long: number;
  /** The last 7 days (today last), then the next 7. */
  days: DayCount[];
  /**
   * Only the latest 50 uploads are read: when they don't reach back a full week, the past counts
   * are a lower bound.
   */
  partial: boolean;
};

/** A connected channel with its live YouTube details. */
export type ChannelSummary = {
  id: string;
  youtubeChannelId: string;
  /** The nickname, else the YouTube title. */
  name: string;
  nickname: string;
  /** The YouTube title ('' when YouTube could not be reached). */
  title: string;
  handle: string;
  picture: string;
  subscribers: number | null;
  /** How many videos the channel should get a day. */
  videosPerDay: number;
  /** The content style id (styles.json) the channel's Shorts are made in; '' when none is set. */
  contentStyle: string;
  /** The owner's standing instructions for this channel's Shorts; '' when there are none. */
  notes: string;
  /** The channel's own template settings on top of its content style's. */
  template: ChannelTemplate;
  /** "full": the grant can also upload (connected in Studio or imported); "read": read-only. */
  access: 'read' | 'full';
  url: string;
  health: ChannelHealth;
  /** Null when YouTube could not be reached. */
  activity: UploadActivity | null;
};

/** Where a planned video stands. */
export type PlannedState = 'needs-upload' | 'overdue' | VideoState | 'linked';

/** A planned video, with its YouTube upload once linked. */
export type PlannedVideoSummary = {
  id: string;
  channelId: string;
  channelName: string;
  title: string;
  /** YYYY-MM-DD */
  targetDate: string;
  state: PlannedState;
  video: VideoSummary | null;
  /** An unlinked upload with the same title, offered as a one-click link. */
  suggestion: VideoSummary | null;
};

/** One channel's page: its summary, uploads and planned videos. */
export type ChannelDetail = {
  channel: ChannelSummary;
  scheduled: VideoSummary[];
  published: VideoSummary[];
  privateVideos: VideoSummary[];
  planned: PlannedVideoSummary[];
};

/** How many days the analytics page covers. */
export type AnalyticsRange = 7 | 28 | 90;

/** One day of a channel's analytics. `shortsViews`/`otherViews` are null without the split. */
export type AnalyticsDaySummary = {
  /** YYYY-MM-DD (YouTube's Pacific-time day). */
  day: string;
  views: number;
  shortsViews: number | null;
  otherViews: number | null;
  watchHours: number;
  likes: number;
  netSubscribers: number;
};

/** A period's totals. */
export type AnalyticsTotals = {
  views: number;
  watchHours: number;
  /** Seconds, weighted by views. */
  averageViewDuration: number;
  likes: number;
  netSubscribers: number;
  shortsViews: number | null;
};

/** A channel's analytics for a range, or why there are none. */
export type ChannelAnalytics =
  | {
      state: 'ready';
      range: AnalyticsRange;
      /** The range's first and last day; the last is the latest day YouTube has figures for. */
      startDay: string;
      endDay: string;
      days: AnalyticsDaySummary[];
      totals: AnalyticsTotals;
      /** The same number of days just before. */
      previous: AnalyticsTotals;
      /** Whether views could be split into Shorts and long-form. */
      split: boolean;
    }
  | {state: 'disabled'; range: AnalyticsRange; project: string; enableUrl: string}
  | {state: 'unavailable'; range: AnalyticsRange; problem: string};

/** A Library bucket, as the Library shows it. */
export type LibraryBucketSummary = {
  id: string;
  name: string;
  channelId: string | null;
  channelName: string | null;
  count: number;
};

/** Where a rendered video stands: not posted, posted by hand, or uploaded (from a plan file). */
export type LibraryPosting =
  | {status: 'not-posted'}
  | {status: 'posted'; channel: string; at: string | null}
  | {
      status: 'uploaded';
      videoId: string;
      url: string;
      publishAt: string | null;
      /** Uploaded by Studio and not live yet, so Studio can still move or delete it. */
      scheduled: boolean;
    };

/** A rendered video in the workspace, as the Library and Previews show it. */
export type LibraryVideoSummary = {
  id: string;
  /** The file name ("01-rdj-doomsday-rome-peace.mp4"). */
  name: string;
  /** The file's full path on this Mac (for "Copy file path"). */
  path: string;
  /** The folder it is in, relative to the workspace ("channel-shorts/reviews/2026-12-07"). */
  folder: string;
  kind: 'final' | 'preview';
  title: string;
  description: string;
  tags: string[];
  /** The channel its plan entry is for (YouTube channel id, @handle or name), or ''. */
  channel: string;
  /** Links to the pages the footage came from, from its plan file or publish page. */
  sources: string[];
  bucketId: string | null;
  archived: boolean;
  posting: LibraryPosting;
  format: 'short' | 'long' | 'unknown';
  duration: number | null;
  width: number | null;
  height: number | null;
  size: number;
  /** When the file was last written. ISO. */
  modifiedAt: string;
};

/** The Library page: finals, buckets, channel names for "Mark as posted", and the connected channels. */
export type LibraryView = {
  videos: LibraryVideoSummary[];
  buckets: LibraryBucketSummary[];
  /**
   * Each video's connected channel (its id), by video id: the one it was uploaded or posted to,
   * else the one its plan entry was made for.
   */
  channelFor: Record<string, string>;
  /** Channel names used before for "Mark as posted", most recent first. */
  postedChannels: string[];
  /** Connected channels; only "full" ones can take uploads from Studio. */
  channels: {
    id: string;
    youtubeChannelId: string;
    name: string;
    title: string;
    handle: string;
    picture: string;
    access: 'read' | 'full';
  }[];
};

/** The sidebar's Library numbers. */
/** A bucket as the Buckets page shows it; the "unsorted" card holds the finals in no bucket. */
export type BucketCardSummary = {
  /** The bucket's id, or 'unsorted'. */
  id: string;
  name: string;
  channel: {id: string; name: string; picture: string} | null;
  /** Finals in it, archived ones not counted. */
  videos: number;
  notPosted: number;
  posted: number;
  bytes: number;
  /** Up to three of its newest finals, for the card's posters. */
  posterIds: string[];
};

export type LibraryTotals = {
  /** Buckets by name, with their finals (archived ones not counted), for the sidebar. */
  buckets: {id: string; name: string; count: number}[];
  finals: number;
  previews: number;
  files: number;
  bytes: number;
};

/** The previews of one video folder. */
export type PreviewGroup = {
  folder: string;
  videos: LibraryVideoSummary[];
  /** True when the folder also has a final render in the Library. */
  hasFinal: boolean;
};

/** Where the Library looks for videos (the Settings page). */
export type LibraryFolders = {
  workspace: string;
  finals: string[];
  previews: string[];
  trash: string;
};

/** A content style the render kit makes Shorts in, named after the channel it was learned from. */
/** A content style's id and name. */
export type StyleName = {id: string; name: string};

/** A channel's own template settings; '' or null means "use the content style's". */
export type ChannelTemplate = {
  /** The headline's highlight colour, #RRGGBB. */
  highlightColor: string;
  /** The headline font: a file in channel-shorts/fonts. */
  captionFace: string;
  /** The headline's type size (the render spec's caption_size). */
  captionSize: number | null;
  /** The headline's line pitch in layout px (the render spec's caption_line_height). */
  captionLineHeight: number | null;
  /** Where the clip starts on the 1080x1920 screen, in px. */
  clipTop: number | null;
  /** The gap between the headline and the clip, in px. */
  captionGap: number | null;
  /** The reaction line's look, one of REACTION_LOOKS' ids. */
  commentLook: string;
};

/** A reaction-line look the renderer knows (render_cinevault.py COMMENT_LOOKS). */
export type ReactionLook = {id: string; name: string};

export type ContentStyleSummary = {
  id: string;
  name: string;
  /** "Meme Short", "Celebrity Short", … */
  kind: string;
  /** The channel the style was learned from ("@popbuzzmemes"). */
  from: string;
  summary: string;
  /** Where the full write-up lives, relative to the workspace. */
  specPath: string;
  /** The write-up itself (Markdown), or '' when the file is missing. */
  spec: string;
  renderedWith: string;
  /** The folder with the channel's analysis (report, frames, cuts, transcripts), or ''. */
  analysisPath: string;
  /** Library finals made in this style (in its output folders). */
  finals: number;
  /** The connected channels whose Shorts are made in this style. */
  channels: {id: string; name: string; picture: string}[];
};

/** A video Studio knows was uploaded or posted, for the Uploads page. */
export type UploadRecord = {
  video: LibraryVideoSummary;
  /** The connected channel it went to: Studio's upload, else the channel or bucket named after one. */
  channelId: string | null;
  /** When it went or goes out (YouTube's publish time, or when it was marked posted). ISO. */
  at: string | null;
};
