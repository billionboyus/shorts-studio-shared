/**
 * Uploading Library videos to YouTube (services/youtube-upload, youtube/uploadVideo) against a
 * simulated Google: read-only channels refused, the details checked the way YouTube checks them,
 * a resumable upload (details first, then the file, only to Google's upload address), a schedule
 * sent as private + publishAt, the new id saved so the video shows as uploaded, a second upload of
 * the same video refused, YouTube's quota error passed on without marking anything uploaded, and
 * `pnpm upload`'s by-path upload (plan details and channel from plan.json, --channel override), and
 * moving a scheduled upload's go-live time (status read and sent back whole, only while YouTube still
 * has it scheduled; a live video, a time too soon or a video Studio didn't upload refused), and
 * deleting a scheduled upload (refused once live; the Library row goes back to not posted).
 */
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, utimes, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {loadServices, rejection, makeSecretsDir} from './_harness.mjs';

console.log = () => {};
console.info = () => {};
console.warn = () => {};
console.error = () => {};
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
await makeSecretsDir();

const readonly = 'https://www.googleapis.com/auth/youtube.readonly';
const full = 'https://www.googleapis.com/auth/youtube';
const uploadBase = 'https://www.googleapis.com/upload/youtube/v3/';

const workspace = await mkdtemp(path.join(os.tmpdir(), 'studio-upload-'));
process.env.STUDIO_WORKSPACE = workspace;
process.env.STUDIO_TRASH_DIR = path.join(workspace, 'trash');
const old = new Date(Date.now() - 60_000);
const MB = 1024 * 1024;
for (const name of [
  '01-thor-rabbit.mp4',
  '02-cap-mjolnir.mp4',
  '03-loki-help.mp4',
  '04-hulk-smash.mp4',
]) {
  const file = path.join(workspace, 'channel-shorts/out/movie-shorts', name);
  await mkdir(path.dirname(file), {recursive: true});
  await writeFile(file, Buffer.alloc(2 * MB, 1));
  await utimes(file, old, old);
}

// 04's plan entry names the channel (here by its YouTube channel id).
await writeFile(
  path.join(workspace, 'channel-shorts/out/movie-shorts/plan.json'),
  JSON.stringify([
    {
      file: '04-hulk-smash.mp4',
      title: 'Hulk smashing Loki',
      description: 'Avengers.',
      tags: ['hulk'],
      channel: 'UC_pipeline',
    },
  ]),
);

// The simulated Google. `youtube.start` decides how the first upload call answers.
const youtube = {start: 'ok', calls: [], status: null};
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {status, headers});
globalThis.fetch = async (url, init = {}) => {
  const href = String(url);
  const form = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : {};
  if (href.endsWith('/token'))
    return json({
      access_token: 'access-for-' + form.refresh_token,
      expires_in: 3600,
      scope: form.scope,
    });
  if (href.includes('/revoke')) throw new Error('Studio must never revoke tokens');
  if (href.includes('youtube/v3/channels')) {
    // Each refresh token belongs to its own channel.
    const owner = init.headers.Authorization.replace('Bearer access-for-', '');
    return json({
      items: [
        {
          id: 'UC_' + owner,
          snippet: {title: owner, thumbnails: {}},
          statistics: {subscriberCount: '1', videoCount: '0'},
          contentDetails: {relatedPlaylists: {uploads: 'UU_' + owner}},
        },
      ],
    });
  }
  if (href.startsWith('https://www.googleapis.com/youtube/v3/videos?part=status&id=')) {
    const id = new URL(href).searchParams.get('id');
    return json({items: youtube.status ? [{id, status: youtube.status}] : []});
  }
  if (
    href === 'https://www.googleapis.com/youtube/v3/videos?part=status' &&
    init.method === 'PUT'
  ) {
    youtube.calls.push({kind: 'status', headers: init.headers, body: JSON.parse(init.body)});
    return json({});
  }
  if (
    href.startsWith('https://www.googleapis.com/youtube/v3/videos?id=') &&
    init.method === 'DELETE'
  ) {
    youtube.calls.push({kind: 'delete', href, headers: init.headers});
    return new Response(null, {status: 204});
  }
  if (href.startsWith(uploadBase + 'videos?uploadType=resumable')) {
    youtube.calls.push({kind: 'start', href, headers: init.headers, body: JSON.parse(init.body)});
    if (youtube.start === 'quota') return json({error: {errors: [{reason: 'quotaExceeded'}]}}, 403);
    const location =
      youtube.start === 'elsewhere'
        ? 'https://evil.example/put'
        : uploadBase + 'videos?upload_id=u1';
    return json({}, 200, {Location: location});
  }
  if (href === uploadBase + 'videos?upload_id=u1') {
    youtube.calls.push({kind: 'put', headers: init.headers, size: init.body.byteLength});
    return json({id: 'newVideo001'});
  }
  throw new Error('Unexpected request ' + href);
};

const {services} = await loadServices(
  'youtube_upload',
  "export {saveConnection, listChannelRows} from './services/channels.service.ts';" +
    "export {libraryView, libraryVideo, uploadRecords, syncLibrary, libraryTotals} from './services/library.service.ts';" +
    "export {uploadToYouTube, plannedUpload, uploadLibraryFile, rescheduleOnYouTube, scheduledFile, deleteFromYouTube} from './services/youtube-upload.service.ts';",
);
const s = services;

await s.saveConnection({refreshToken: 'reader', grantedScope: readonly, source: 'device'});
await s.saveConnection({refreshToken: 'pipeline', grantedScope: full, source: 'import'});
const rows = await s.listChannelRows();
const reader = rows.find(row => row.access === 'read');
const pipeline = rows.find(row => row.access === 'full');

await s.syncLibrary(true);
const view = await s.libraryView();
assert.deepEqual(
  view.channels.map(channel => channel.access).sort(),
  ['full', 'read'],
  'the Library knows which channels can take uploads',
);
const video = name => view.videos.find(item => item.name === name);
const thor = video('01-thor-rabbit.mp4');
// Before any upload, a video shows the channel its plan entry was made for; one without a plan
// channel shows none.
assert.equal(
  view.channelFor[video('04-hulk-smash.mp4').id],
  pipeline.id,
  'made for its plan channel',
);
assert.equal(view.channelFor[thor.id], undefined, 'no plan channel, not posted: no channel');
const good = {
  channelId: pipeline.id,
  title: 'Thor calling Rocket a rabbit',
  description: 'Infinity War.',
  tags: ['#marvel', 'thor', 'thor', 'infinity war'],
  privacy: 'public',
  publishAt: null,
};

// Refused before anything is sent: read-only channel, bad details, a schedule too soon.
const refused = async (input, status) =>
  assert.equal((await rejection(() => s.uploadToYouTube(thor.id, input))).status, status);
await refused({...good, channelId: reader.id}, 403);
await refused({...good, title: '  '}, 400);
await refused({...good, title: 'x'.repeat(101)}, 400);
await refused({...good, title: 'Thor <3'}, 400);
await refused({...good, tags: ['x'.repeat(501)]}, 400);
await refused({...good, privacy: 'friends'}, 400);
await refused({...good, publishAt: new Date(Date.now() + 60_000).toISOString()}, 400);
await refused({...good, channelId: 'not-a-channel'}, 404);
assert.equal(youtube.calls.length, 0, 'nothing reached YouTube');

// A scheduled upload: details first (private + publishAt), then the whole file.
const publishAt = new Date(Date.now() + 2 * 24 * 3600_000).toISOString();
const result = await s.uploadToYouTube(thor.id, {...good, publishAt});
assert.deepEqual(result, {videoId: 'newVideo001', url: 'https://youtube.com/shorts/newVideo001'});
const [start, put] = youtube.calls;
assert.equal(start.headers.Authorization, 'Bearer access-for-pipeline');
assert.equal(start.headers['X-Upload-Content-Length'], String(2 * MB));
assert.equal(start.body.snippet.title, good.title);
assert.deepEqual(start.body.snippet.tags, ['marvel', 'thor', 'infinity war']);
assert.equal(start.body.status.privacyStatus, 'private', 'scheduled uploads start private');
assert.equal(start.body.status.publishAt, publishAt);
assert.equal(put.size, 2 * MB);
assert.equal(put.headers['Content-Type'], 'video/mp4');

const uploaded = await s.libraryVideo(thor.id);
assert.deepEqual(uploaded.posting, {
  status: 'uploaded',
  videoId: 'newVideo001',
  url: 'https://youtube.com/shorts/newVideo001',
  publishAt,
  scheduled: true,
});
// Once its time passes it is no longer scheduled, so the pages stop offering to delete it.
const realNow = Date.now;
Date.now = () => Date.parse(publishAt) + 1000;
assert.equal((await s.libraryVideo(thor.id)).posting.scheduled, false, 'live, not scheduled');
Date.now = realNow;
const record = (await s.uploadRecords()).find(item => item.video.id === thor.id);
assert.ok(record, 'the upload is in the records');
assert.equal(record.channelId, pipeline.id, 'the record knows the channel it went to');
const {channelFor} = await s.libraryView();
assert.equal(channelFor[thor.id], pipeline.id, 'the Library row shows that channel');
// The upload is filed in the channel's bucket, made for it on its first upload.
const {buckets} = await s.libraryTotals();
assert.equal(buckets.length, 1);
assert.equal(uploaded.bucketId, buckets[0].id);
assert.equal(buckets[0].count, 1);
assert.equal((await rejection(() => s.uploadToYouTube(thor.id, good))).status, 409);

// YouTube's quota error is passed on and the video stays not uploaded.
youtube.start = 'quota';
const cap = video('02-cap-mjolnir.mp4');
assert.equal((await rejection(() => s.uploadToYouTube(cap.id, good))).status, 429);
assert.equal((await s.libraryVideo(cap.id)).posting.status, 'not-posted');

// The file is only ever sent to Google's own upload address.
youtube.start = 'elsewhere';
const before = youtube.calls.filter(call => call.kind === 'put').length;
const loki = video('03-loki-help.mp4');
assert.equal((await rejection(() => s.uploadToYouTube(loki.id, good))).status, 502);
assert.equal(youtube.calls.filter(call => call.kind === 'put').length, before);
assert.equal((await s.libraryVideo(loki.id)).posting.status, 'not-posted');

// `pnpm upload`: a file by path, its details and channel from its plan entry.
youtube.start = 'ok';
const hulkFile = path.join(workspace, 'channel-shorts/out/movie-shorts/04-hulk-smash.mp4');
const plan = await s.plannedUpload(hulkFile);
assert.equal(plan.channel.id, pipeline.id, 'the plan entry names the channel by its id');
assert.equal(plan.title, 'Hulk smashing Loki');
assert.deepEqual(plan.tags, ['hulk']);
assert.equal((await rejection(() => s.plannedUpload(hulkFile, 'UC_reader'))).status, 403);
assert.equal((await rejection(() => s.plannedUpload(hulkFile, 'nobody'))).status, 404);
assert.equal(
  (await rejection(() => s.plannedUpload(path.join(workspace, 'elsewhere.mp4')))).status,
  404,
  'only Library files',
);
const later = new Date(Date.now() + 3 * 3600_000).toISOString();
const byPath = await s.uploadLibraryFile(hulkFile, {publishAt: later});
assert.equal(byPath.videoId, 'newVideo001');
const sent = youtube.calls.filter(call => call.kind === 'start').at(-1);
assert.equal(sent.body.snippet.title, 'Hulk smashing Loki');
assert.equal(sent.body.status.publishAt, later);
assert.equal((await rejection(() => s.plannedUpload(hulkFile))).status, 409, 'no second upload');

// Rescheduling: only an upload YouTube still has scheduled, sending its status back whole.
const moved = new Date(Date.now() + 5 * 24 * 3600_000).toISOString();
const moves = () => youtube.calls.filter(call => call.kind === 'status').length;
youtube.status = {privacyStatus: 'private', publishAt, license: 'youtube', embeddable: true};
const reschedule = (id, at) => s.rescheduleOnYouTube(id, {publishAt: at});
assert.equal((await rejection(() => reschedule(thor.id, null))).status, 400);
assert.equal(
  (await rejection(() => reschedule(thor.id, new Date(Date.now() + 60_000).toISOString()))).status,
  400,
  'at least 15 minutes ahead',
);
assert.equal((await rejection(() => reschedule(cap.id, moved))).status, 409, 'not uploaded');
assert.equal(moves(), 0);
const result2 = await reschedule(thor.id, moved);
assert.equal(result2.publishAt, moved);
const change = youtube.calls.at(-1);
assert.equal(change.headers.Authorization, 'Bearer access-for-pipeline');
assert.deepEqual(change.body, {
  id: 'newVideo001',
  status: {privacyStatus: 'private', publishAt: moved, license: 'youtube', embeddable: true},
});
assert.equal((await s.libraryVideo(thor.id)).posting.publishAt, moved, 'the Library knows');
assert.equal((await s.scheduledFile(thor.path)).publishAt, moved, '`pnpm reschedule` reads it');
// Already live, or gone from YouTube: refused before any change is sent.
youtube.status = {privacyStatus: 'public', license: 'youtube'};
assert.equal((await rejection(() => reschedule(thor.id, moved))).status, 409, 'live stays live');
youtube.status = {privacyStatus: 'private', publishAt: new Date(Date.now() - 1000).toISOString()};
assert.equal((await rejection(() => reschedule(thor.id, moved))).status, 409, 'time passed');
youtube.status = null;
assert.equal((await rejection(() => reschedule(thor.id, moved))).status, 404);
assert.equal(moves(), 1, 'only the one good move reached YouTube');

// Deleting: refused once live, otherwise sent and the Library row goes back to not posted.
const deletes = () => youtube.calls.filter(call => call.kind === 'delete').length;
youtube.status = {privacyStatus: 'public'};
assert.equal((await rejection(() => s.deleteFromYouTube(thor.id))).status, 409, 'never a live one');
assert.equal((await rejection(() => s.deleteFromYouTube(cap.id))).status, 409, 'not uploaded');
assert.equal(deletes(), 0);
youtube.status = {privacyStatus: 'private', publishAt: moved};
assert.deepEqual(await s.deleteFromYouTube(thor.id), {videoId: 'newVideo001'});
const removal = youtube.calls.at(-1);
assert.equal(removal.href, 'https://www.googleapis.com/youtube/v3/videos?id=newVideo001');
assert.equal(removal.headers.Authorization, 'Bearer access-for-pipeline');
assert.equal(
  (await s.libraryVideo(thor.id)).posting.status,
  'not-posted',
  'the file stays, unposted',
);
assert.equal(deletes(), 1);

process.stdout.write('youtube_upload: all checks passed\n');
