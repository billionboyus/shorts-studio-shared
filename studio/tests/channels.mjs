/**
 * Channels, uploads and planned videos (services/channel-connect, channels, uploads,
 * planned-videos) on a SQLite database with the real migrations, against a simulated Google and
 * YouTube: the device sign-in (polling pace, full YouTube scope, encrypted device code, token
 * file), access tokens for exactly the channel's scope, no revoke on disconnect, sorting uploads
 * into scheduled/published/private, Shorts vs long-form, uploads per day, channel health, and
 * linking planned videos.
 */
import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync, unlinkSync, writeFileSync} from 'node:fs';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {loadServices, rejection, makeSecretsDir} from './_harness.mjs';

console.log = () => {};
console.info = () => {};
console.warn = () => {};
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
const secrets = await makeSecretsDir();
// A workspace of its own, so channels.json is written here and never into the real one.
const workspace = await mkdtemp(path.join(os.tmpdir(), 'studio-workspace-'));
process.env.STUDIO_WORKSPACE = workspace;
await mkdir(path.join(workspace, 'channel-shorts/styles'), {recursive: true});
await writeFile(
  path.join(workspace, 'channel-shorts/styles/styles.json'),
  JSON.stringify({styles: [{id: 'cinevault', name: 'Cine Vault style'}]}),
);
// The render kit's fonts: a channel's headline font must be one of them.
await mkdir(path.join(workspace, 'channel-shorts/fonts'));
await writeFile(path.join(workspace, 'channel-shorts/fonts/Inter-Bold.ttf'), '');
const manifest = () =>
  JSON.parse(readFileSync(path.join(workspace, 'channel-shorts/channels.json'), 'utf8'));

const readonly = 'https://www.googleapis.com/auth/youtube.readonly';
const hour = 3600_000;
const day = 24 * hour;
const iso = offset => new Date(Date.now() + offset).toISOString();

// The simulated Google and YouTube. `google.device` decides what the token endpoint says to a
// device-code poll; refresh answers with `google.refreshScope`.
const full = 'https://www.googleapis.com/auth/youtube';
// refreshScope: what Google says the access token carries (null: the scope that was asked for).
const google = {device: 'authorization_pending', grantScope: readonly, refreshScope: null};
const calls = [];
const uploads = [
  {
    id: 'sched000001',
    title: 'Tomorrow clip',
    privacy: 'private',
    publishAt: iso(30 * hour),
    at: iso(-day),
    duration: 'PT45S',
    size: [203, 360],
  },
  {
    id: 'sched000002',
    title: 'Later clip',
    privacy: 'private',
    publishAt: iso(3 * day),
    at: iso(-day),
    duration: 'PT12M3S',
    size: [640, 360],
  },
  {
    id: 'publ0000001',
    title: 'Yesterday clip',
    privacy: 'public',
    publishAt: null,
    at: iso(-day),
    duration: 'PT2M30S',
    size: [203, 360],
    // YouTube sends counts as strings and leaves commentCount out when comments are off.
    stats: {viewCount: '1200', likeCount: '40'},
  },
  {id: 'priv0000001', title: 'Draft clip', privacy: 'private', publishAt: null, at: iso(-2 * hour)},
  {
    id: 'unli0000001',
    title: 'Unlisted clip',
    privacy: 'unlisted',
    publishAt: null,
    at: iso(-3 * day),
  },
];
const json = (body, status = 200) => new Response(JSON.stringify(body), {status});
globalThis.fetch = async (url, init = {}) => {
  const href = String(url);
  const form = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : {};
  calls.push({href, form, auth: init.headers?.Authorization});
  if (href.endsWith('/device/code'))
    return json({
      device_code: 'secret-device-code',
      user_code: 'ABCD-EFGH',
      verification_url: 'https://www.google.com/device',
      expires_in: 1800,
      interval: 5,
    });
  if (href.endsWith('/token') && form.grant_type?.includes('device_code')) {
    if (google.device !== 'ok') return json({error: google.device}, 428);
    return json({
      access_token: 'device-access',
      refresh_token: 'device-refresh',
      expires_in: 3600,
      scope: google.grantScope,
    });
  }
  if (href.endsWith('/token') && form.grant_type === 'refresh_token') {
    if (form.refresh_token === 'revoked') return json({error: 'invalid_grant'}, 400);
    return json({
      access_token: 'access-for-' + form.refresh_token,
      expires_in: 3600,
      scope: google.refreshScope ?? form.scope,
    });
  }
  if (href.includes('/revoke')) throw new Error('The tracker must never revoke tokens');
  if (href.includes('youtube/v3/channels'))
    return json({
      items: [
        {
          id: 'UC_main',
          snippet: {
            title: 'Main Channel',
            customUrl: '@main',
            thumbnails: {default: {url: 'https://yt3.ggpht.com/a'}},
          },
          statistics: {subscriberCount: '1200', videoCount: '5'},
          contentDetails: {relatedPlaylists: {uploads: 'UU_main'}},
        },
      ],
    });
  if (href.includes('youtube/v3/playlistItems'))
    return json({items: uploads.map(video => ({contentDetails: {videoId: video.id}}))});
  if (href.includes('youtube/v3/videos'))
    return json({
      items: uploads.map(video => ({
        id: video.id,
        snippet: {title: video.title, publishedAt: video.at, thumbnails: {}},
        status: {
          privacyStatus: video.privacy,
          ...(video.publishAt ? {publishAt: video.publishAt} : {}),
        },
        ...(video.duration ? {contentDetails: {duration: video.duration}} : {}),
        ...(video.size
          ? {player: {embedWidth: String(video.size[0]), embedHeight: String(video.size[1])}}
          : {}),
        ...(video.stats ? {statistics: video.stats} : {}),
      })),
    });
  throw new Error('Unexpected request ' + href);
};

const {query, services} = await loadServices(
  'channels',
  "export {startConnect, pollConnect} from './services/channel-connect.service.ts';" +
    "export {saveChannelSettings, removeChannel} from './services/channel-manifest.service.ts';" +
    "export {saveConnection, updateChannel, disconnectChannel, listChannelRows, accessOfGrant, forgetChannelReads, accessToken} from './services/channels.service.ts';" +
    "export {channelHealth, allSnapshots, snapshot, channelSummary, formatOf, uploadActivity, combinedActivity, recentUploads} from './services/uploads.service.ts';" +
    "export {durationSeconds} from './services/youtube/youtube.ts';" +
    "export {localDay, formatSource} from './lib/format.ts';" +
    "export {addPlannedVideo, linkPlannedVideo, deletePlannedVideo, channelDetail, plansNeedingUpload} from './services/planned-videos.service.ts';",
);
const s = services;

// Starting a sign-in asks Google for full YouTube access and stores the device code encrypted.
const start = await s.startConnect();
assert.equal(start.userCode, 'ABCD-EFGH');
assert.equal(calls.find(call => call.href.endsWith('/device/code')).form.scope, full);
const [attempt] = await query('SELECT device_code FROM device_sign_ins');
assert.ok(!attempt.device_code.includes('secret-device-code'), 'device code is encrypted');

// Polling sooner than Google's interval doesn't call Google.
const before = calls.length;
assert.deepEqual(await s.pollConnect(start.attemptId), {status: 'pending'});
assert.equal(calls.length, before);
const due = () => query('UPDATE device_sign_ins SET next_poll_at = ?', [Date.now() - 1]);

// slow_down makes the wait 5 seconds longer.
google.device = 'slow_down';
await due();
assert.equal((await s.pollConnect(start.attemptId)).status, 'pending');
assert.equal((await query('SELECT interval FROM device_sign_ins'))[0].interval, 10);

// A grant without full YouTube access, or with anything outside YouTube, is refused and nothing
// is saved.
google.device = 'ok';
for (const scope of [readonly, full + ' https://www.googleapis.com/auth/drive.file']) {
  google.grantScope = scope;
  const attempt = await s.startConnect();
  await due();
  assert.match((await rejection(() => s.pollConnect(attempt.attemptId))).message, /full YouTube/);
}
assert.equal((await s.listChannelRows()).length, 0);

// A full grant (an earlier read-only grant may come back with it) connects the channel with full
// access; its token goes to .secrets/channels/<channel id>.json (owner-only, with the app's client
// from client_secret.json), not to the database.
google.grantScope = full + ' ' + readonly;
const again = await s.startConnect();
await query('UPDATE device_sign_ins SET next_poll_at = ?', [Date.now() - 1]);
assert.deepEqual(await s.pollConnect(again.attemptId), {
  status: 'connected',
  title: 'Main Channel',
});
const rows = await s.listChannelRows();
assert.equal(rows.length, 1);
assert.equal(rows[0].access, 'full');
assert.ok(!('credentials' in rows[0]), 'no token in the database');
const tokenPath = path.join(secrets, 'channels', 'UC_main.json');
const saved = JSON.parse(readFileSync(tokenPath, 'utf8'));
assert.equal(saved.refresh_token, 'device-refresh');
assert.equal(saved.client_id, 'app-client');
assert.deepEqual(saved.scopes, [full, readonly]);
assert.equal(saved.source, 'device');
assert.equal(statSync(tokenPath).mode & 0o777, 0o600, 'token file is owner-only');
assert.equal((await query('SELECT * FROM device_sign_ins')).length, 0, 'the attempt is finished');
const channelId = rows[0].id;
// Connecting writes channel-shorts/channels.json for the skill, with no style yet and no tokens.
assert.deepEqual(manifest().channels, [
  {
    youtubeChannelId: 'UC_main',
    name: 'Main Channel',
    title: 'Main Channel',
    handle: '@main',
    style: null,
    styleName: null,
    videosPerDay: 6, // a new channel posts 6 a day until the owner changes it
    notes: '',
    template: {},
    access: 'full',
  },
]);
assert.ok(!JSON.stringify(manifest()).includes('refresh'), 'no tokens in channels.json');

// A pipeline's full grant is imported as full access (Google can't narrow it to read-only), and
// refreshed through its own client for exactly that scope; reconnecting the same channel updates
// it instead of adding a second row.
calls.length = 0;
await s.saveConnection({
  refreshToken: 'pipeline-refresh',
  grantedScope: 'https://www.googleapis.com/auth/youtube',
  client: {clientId: 'pipeline-client', clientSecret: 'pipeline-secret'},
  source: 'import',
});
const refresh = calls.find(call => call.form.grant_type === 'refresh_token');
assert.equal(refresh.form.scope, full);
assert.equal(refresh.form.client_id, 'pipeline-client');
assert.equal(JSON.parse(readFileSync(tokenPath, 'utf8')).client_id, 'pipeline-client');
assert.equal((await s.listChannelRows()).length, 1);
assert.equal((await s.listChannelRows())[0].access, 'full');
assert.equal(s.channelSummary((await s.allSnapshots())[0]).access, 'full');
// A grant with the youtube scope is full access; youtube.readonly alone is read-only.
assert.equal(s.accessOfGrant(full + ' ' + readonly), 'full');
assert.equal(s.accessOfGrant(readonly), 'read');
// A grant without YouTube is refused.
assert.equal(
  (
    await rejection(() =>
      s.saveConnection({
        refreshToken: 'x',
        grantedScope: 'https://www.googleapis.com/auth/drive.file',
        source: 'import',
      }),
    )
  ).status,
  400,
);

// Live uploads are sorted into scheduled, published and private; health follows the rhythm.
const [snap] = await s.allSnapshots();
const summary = s.channelSummary(snap);
assert.equal(summary.name, 'Main Channel');
assert.equal(summary.subscribers, 1200);
assert.equal(summary.health.state, 'on-track', 'videos are scheduled for the next 3 days');
assert.equal(summary.health.scheduledCount, 2);
assert.equal(summary.health.nextScheduled.id, 'sched000001');

// Shorts are vertical and at most 3 minutes; the length and shape come in the same videos call.
assert.ok(calls.some(call => call.href.includes('part=snippet,status,contentDetails,player')));
const byId = Object.fromEntries(snap.youtube.videos.map(video => [video.id, video]));
assert.equal(byId.sched000001.format, 'short');
assert.equal(byId.sched000002.format, 'long');
assert.equal(byId.sched000002.duration, 723);
assert.equal(byId.publ0000001.format, 'short', 'a vertical 2:30 video is a Short');
assert.equal(byId.priv0000001.duration, null, 'still processing: no length yet');
assert.equal(byId.priv0000001.format, 'processing');
assert.equal(s.formatOf({durationSeconds: 150, vertical: false}), 'long', 'horizontal is long');
assert.equal(s.formatOf({durationSeconds: 200, vertical: true}), 'long', 'over 3 minutes');
assert.equal(s.formatOf({durationSeconds: 50, vertical: null}), 'short', 'unknown shape, ≤ 1 min');
assert.equal(s.formatOf({durationSeconds: 90, vertical: null}), 'long');

// Source links read as the site and, when the link names it, the account.
for (const [url, label] of [
  ['https://www.tiktok.com/@etalkctv/video/7718138031311523080', 'TikTok · @etalkctv'],
  ['https://www.youtube.com/watch?v=DEazV0OOoWc', 'YouTube'],
  ['https://youtu.be/DEazV0OOoWc', 'YouTube'],
  ['https://www.instagram.com/reel/Dg12Md-oD7H/', 'Instagram'],
  ['https://x.com/someone/status/1234567890', 'X · @someone'],
  ['https://www.example.org/a/b', 'example.org'],
  ['not a link', 'not a link'],
])
  assert.equal(s.formatSource(url), label);
assert.equal(s.formatOf({durationSeconds: null, vertical: false}), 'processing');
assert.equal(s.durationSeconds('PT1H2M9S'), 3729);
assert.equal(s.durationSeconds('P1DT1S'), 86401);
assert.equal(s.durationSeconds('PT'), null);
assert.equal(s.durationSeconds('P0D'), null, 'still processing');
assert.equal(s.durationSeconds('soon'), null);

// Uploads per day: published in the last 7 days (rate), scheduled for the next 7 (chart only).
const activity = summary.activity;
assert.equal(activity.days.length, 14);
assert.equal(activity.days[6].day, s.localDay(), 'today is the 7th day');
assert.ok(activity.days.slice(7).every(entry => entry.upcoming));
assert.equal(activity.shorts, 1);
assert.equal(activity.long, 0);
assert.equal(activity.perDay, 1 / 7);
assert.equal(activity.partial, false);
const countOn = offset =>
  activity.days.find(entry => entry.day === s.localDay(Date.now() + offset));
assert.equal(countOn(-day).shorts, 1, 'the published Short counts on its day');
assert.equal(countOn(3 * day).long, 1, 'the scheduled long-form video counts on its day');
const charted = activity.days.reduce((total, entry) => total + entry.shorts + entry.long, 0);
assert.equal(charted, 3, 'private and unlisted uploads are not counted');
// With all 50 read uploads inside the week, older ones may be missing: the counts are a floor.
const many = Array.from({length: 50}, (_, index) => ({
  ...byId.publ0000001,
  id: 'many' + index,
  time: iso(-index * hour),
}));
const busy = s.uploadActivity(many);
assert.equal(busy.partial, true);
assert.equal(busy.shorts, 50);
const both = s.combinedActivity([activity, null, busy]);
assert.equal(both.shorts, 51);
assert.equal(both.days[6].shorts, activity.days[6].shorts + busy.days[6].shorts);
assert.equal(s.combinedActivity([null]), null);

// Each upload carries its counts; missing ones (comments off, no statistics) are null, not 0.
assert.equal(byId.publ0000001.views, 1200);
assert.equal(byId.publ0000001.likes, 40);
assert.equal(byId.publ0000001.comments, null);
assert.equal(byId.priv0000001.views, null);
// Recent uploads: public only, newest first, views per day since going public (at least a day),
// bars sized against the most viewed.
const older = {...byId.publ0000001, id: 'publ0000002', time: iso(-10 * day), views: 300};
const hidden = {...byId.publ0000001, id: 'publ0000003', time: iso(-20 * day), views: null};
const recent = s.recentUploads([...snap.youtube.videos, hidden, older]);
assert.deepEqual(
  recent.map(video => video.id),
  ['publ0000001', 'publ0000002', 'publ0000003'],
);
assert.ok(Math.abs(recent[0].viewsPerDay - 1200) < 1, 'a day-old video: its views are its rate');
assert.ok(Math.abs(recent[1].viewsPerDay - 30) < 0.1);
assert.deepEqual(
  recent.map(video => video.share),
  [1, 0.25, 0],
);
assert.equal(recent[2].viewsPerDay, null);
assert.equal(s.recentUploads(snap.youtube.videos, 0).length, 0);
const fresh = s.recentUploads([{...older, time: iso(-hour)}]);
assert.equal(fresh[0].viewsPerDay, 300, 'an hour-old video counts as a full day');

const detail = await s.channelDetail(channelId);
assert.deepEqual(
  detail.scheduled.map(video => video.id),
  ['sched000001', 'sched000002'],
);
assert.deepEqual(
  detail.published.map(video => video.id),
  ['publ0000001'],
);
assert.deepEqual(detail.privateVideos.map(video => video.id).sort(), [
  'priv0000001',
  'unli0000001',
]);

// Health: a channel is on track only while a full day of its videos is lined up (N a day means
// the next is due 1/N days after the latest).
const published = (offset, id = 'p') => ({
  id,
  title: '',
  thumbnail: '',
  state: 'published',
  time: iso(offset),
  url: '',
});
const scheduledAt = offset => ({...published(offset), state: 'scheduled'});
assert.equal(s.channelHealth([published(-2 * day)], 1).state, 'needs-upload');
assert.equal(s.channelHealth([scheduledAt(1.5 * day)], 1).state, 'on-track');
{
  const video = scheduledAt(1.5 * day);
  const due = Date.parse(s.channelHealth([video], 1).nextDue) - Date.parse(video.time);
  assert.equal(due, day);
}
assert.equal(s.channelHealth([scheduledAt(0.5 * day)], 6).state, 'needs-upload');
{
  const video = scheduledAt(0.9 * day);
  const due = Date.parse(s.channelHealth([video], 6).nextDue) - Date.parse(video.time);
  assert.equal(due, day / 6);
}
assert.equal(s.channelHealth([scheduledAt(0.9 * day)], 6).state, 'on-track');
assert.equal(s.channelHealth([], 1).state, 'needs-upload');
assert.equal(s.channelHealth([], 1).nextDue, null);

// A channel's YouTube read is reused for a minute, so moving between pages doesn't refetch it;
// a change to the channel clears it.
const youtubeFetch = globalThis.fetch;
let youtubeCalls = 0;
globalThis.fetch = (url, init) => {
  if (String(url).includes('googleapis.com/youtube')) youtubeCalls += 1;
  return youtubeFetch(url, init);
};
await s.allSnapshots();
assert.equal(youtubeCalls, 0, 'the second visit reuses the read');
s.forgetChannelReads(snap.row.id);
await s.allSnapshots();
assert.ok(youtubeCalls > 0, 'a cleared read goes back to YouTube');
// After a minute the last read is shown at once while a new one loads in the background; past
// half an hour the visit waits for YouTube again.
const realNow = Date.now;
const later = offset => (Date.now = () => realNow() + offset);
const slowFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).includes('googleapis.com/youtube')) await new Promise(r => setTimeout(r, 150));
  return slowFetch(url, init);
};
later(2 * 60_000);
youtubeCalls = 0;
let started = realNow();
const stale = await s.snapshot(snap.row.id);
assert.ok(realNow() - started < 100, 'a stale read is shown without waiting on YouTube');
assert.ok(stale.youtube, 'the stale read still has the channel');
await new Promise(r => setTimeout(r, 600));
assert.ok(youtubeCalls > 0, 'a background refresh ran');
const callsAfterRefresh = youtubeCalls;
await s.snapshot(snap.row.id);
assert.equal(youtubeCalls, callsAfterRefresh, 'the refreshed read is fresh again');
later(2 * 60_000 + 31 * 60_000);
started = realNow();
await s.snapshot(snap.row.id);
assert.ok(realNow() - started >= 140, 'a read older than half an hour waits for YouTube');
Date.now = realNow;
globalThis.fetch = youtubeFetch;

// A refresh that comes back wider than read-only is refused, and the channel shows unavailable.
google.refreshScope = readonly + ' https://www.googleapis.com/auth/youtube.upload';
await query('UPDATE channels SET videos_per_day = 2');
await s.saveConnection({refreshToken: 'wide', grantedScope: readonly, source: 'device'}).then(
  () => assert.fail('should refuse'),
  error => assert.match(error.message, /different access/),
);
google.refreshScope = null;

// Settings are validated; the content style must be one of styles.json's, and saving rewrites
// channels.json with it.
await s.saveChannelSettings(channelId, {
  nickname: ' Shorts ',
  videosPerDay: 6,
  contentStyle: 'cinevault',
});
assert.equal((await s.listChannelRows())[0].videosPerDay, 6);
assert.equal(manifest().channels[0].videosPerDay, 6);
assert.equal((await s.listChannelRows())[0].nickname, 'Shorts');
assert.equal((await s.listChannelRows())[0].contentStyle, 'cinevault');
assert.equal(s.channelSummary((await s.allSnapshots())[0]).contentStyle, 'cinevault');
assert.deepEqual(
  [manifest().channels[0].name, manifest().channels[0].style, manifest().channels[0].styleName],
  ['Shorts', 'cinevault', 'Cine Vault style'],
);
assert.equal(
  (
    await rejection(() =>
      s.updateChannel(channelId, {nickname: '', videosPerDay: 3, contentStyle: 'made-up'}),
    )
  ).status,
  400,
);
// Notes are saved trimmed, reach channels.json and the summary, and are kept when left out.
await s.saveChannelSettings(channelId, {
  nickname: 'Shorts',
  videosPerDay: 6,
  notes: '  Only recreate the top Shorts of @example.  ',
});
assert.equal((await s.listChannelRows())[0].notes, 'Only recreate the top Shorts of @example.');
assert.equal(manifest().channels[0].notes, 'Only recreate the top Shorts of @example.');
assert.equal(s.channelSummary((await s.allSnapshots())[0]).notes, manifest().channels[0].notes);
await s.updateChannel(channelId, {nickname: 'Shorts', videosPerDay: 6});
assert.equal((await s.listChannelRows())[0].notes, 'Only recreate the top Shorts of @example.');
assert.equal(
  (
    await rejection(() =>
      s.updateChannel(channelId, {nickname: '', videosPerDay: 3, notes: 'x'.repeat(4001)}),
    )
  ).status,
  400,
);
// Template settings are checked, saved, and written to channels.json under the render spec's keys.
await s.saveChannelSettings(channelId, {
  nickname: 'Shorts',
  videosPerDay: 6,
  template: {
    highlightColor: '#ff3ea5',
    captionFace: 'Inter-Bold.ttf',
    captionSize: 45,
    captionLineHeight: 68,
    clipTop: 680,
    captionGap: 50,
    commentLook: 'montserrat',
  },
});
assert.deepEqual(s.channelSummary((await s.allSnapshots())[0]).template, {
  highlightColor: '#FF3EA5',
  captionFace: 'Inter-Bold.ttf',
  captionSize: 45,
  captionLineHeight: 68,
  clipTop: 680,
  captionGap: 50,
  commentLook: 'montserrat',
});
assert.deepEqual(manifest().channels[0].template, {
  highlight_color: '#FF3EA5',
  caption_face: 'Inter-Bold.ttf',
  caption_size: 45,
  caption_line_height: 68,
  clip_top: 680,
  caption_gap: 50,
  comment_look: 'montserrat',
});
for (const template of [
  {highlightColor: 'pink'},
  {captionFace: '../secret.ttf'},
  {captionFace: 'Missing.ttf'},
  {clipTop: 5000},
  {captionGap: -1},
  {captionSize: 12},
  {captionLineHeight: 500},
  {commentLook: 'comic-sans'},
  'Inter',
]) {
  assert.equal(
    (await rejection(() => s.updateChannel(channelId, {nickname: '', videosPerDay: 6, template})))
      .status,
    400,
    JSON.stringify(template),
  );
}
// Empty fields go back to the style's own values.
await s.updateChannel(channelId, {
  nickname: 'Shorts',
  videosPerDay: 6,
  template: {
    highlightColor: '',
    captionFace: '',
    captionSize: '',
    captionLineHeight: null,
    clipTop: null,
    captionGap: '',
  },
});
assert.equal((await s.listChannelRows())[0].clipTop, null);
assert.equal((await s.listChannelRows())[0].captionSize, null);
await s.saveChannelSettings(channelId, {nickname: 'Shorts', videosPerDay: 6, template: {}});
assert.deepEqual(manifest().channels[0].template, {});
// Leaving the style out keeps it; '' clears it.
await s.updateChannel(channelId, {nickname: 'Shorts', videosPerDay: 3});
assert.equal((await s.listChannelRows())[0].contentStyle, 'cinevault');
await s.updateChannel(channelId, {nickname: 'Shorts', videosPerDay: 3, contentStyle: ''});
assert.equal((await s.listChannelRows())[0].contentStyle, '');
assert.equal(
  (await rejection(() => s.updateChannel(channelId, {nickname: '', videosPerDay: 0}))).status,
  400,
);
assert.equal(
  (await rejection(() => s.updateChannel('not-a-uuid', {nickname: '', videosPerDay: 1}))).status,
  404,
);

// Planned videos: validation, same-title suggestion, linking only real uploads, once each.
assert.equal(
  (await rejection(() => s.addPlannedVideo({channelId, title: 'x', targetDate: '2026-02-30'})))
    .status,
  400,
);
await s.addPlannedVideo({channelId, title: 'tomorrow  CLIP', targetDate: '2099-01-01'});
await s.addPlannedVideo({channelId, title: 'Old idea', targetDate: '2000-01-01'});
let waiting = await s.plansNeedingUpload();
assert.deepEqual(
  waiting.map(plan => [plan.title, plan.state]),
  [
    ['Old idea', 'overdue'],
    ['tomorrow  CLIP', 'needs-upload'],
  ],
);
assert.equal(waiting[1].suggestion.id, 'sched000001', 'same title (case and spaces aside)');
assert.equal(waiting[1].channelName, 'Shorts');
await s.linkPlannedVideo(waiting[1].id, 'sched000001');
assert.equal(
  (await rejection(() => s.linkPlannedVideo(waiting[0].id, 'sched000001'))).status,
  400,
  'already linked',
);
assert.equal(
  (await rejection(() => s.linkPlannedVideo(waiting[0].id, 'zzzzzzzzzzz'))).status,
  400,
  'not an upload',
);
const linked = (await s.channelDetail(channelId)).planned.find(plan => plan.video);
assert.equal(linked.state, 'scheduled', 'a linked plan shows its upload’s live state');
waiting = await s.plansNeedingUpload();
assert.deepEqual(
  waiting.map(plan => plan.title),
  ['Old idea'],
);
await s.linkPlannedVideo(linked.id, null);
assert.equal((await s.plansNeedingUpload()).length, 2);

// A missing token file is a clear 409 asking to reconnect.
s.forgetChannelReads(channelId);
const kept = readFileSync(tokenPath, 'utf8');
unlinkSync(tokenPath);
assert.equal((await rejection(() => s.accessToken(rows[0]))).status, 409);
writeFileSync(tokenPath, kept, {mode: 0o600});

// Disconnecting removes the channel, its plans and its token file, and never revokes the grant.
await s.removeChannel(channelId);
assert.deepEqual(manifest().channels, [], 'removing the channel takes it out of channels.json');
assert.ok(!existsSync(tokenPath), 'token file removed');
assert.equal((await s.listChannelRows()).length, 0);
assert.equal((await query('SELECT * FROM planned_videos')).length, 0);
assert.ok(!calls.some(call => call.href.includes('revoke')));

// A revoked grant is a clear 401, not a crash.
await s.saveConnection({refreshToken: 'revoked', grantedScope: readonly, source: 'device'}).then(
  () => assert.fail('should refuse'),
  error => assert.equal(error.status, 401),
);

process.stdout.write('channels: all checks passed\n');
