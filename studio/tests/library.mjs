/**
 * The Library (services/library.service, media/*) against a temporary workspace: finals vs
 * previews by folder and file name, small and still-changing files skipped, titles from plan files
 * and publish.md, a plan's video_id counting as uploaded, a moved file keeping its row, buckets,
 * archive, mark posted, upload records, content styles from styles.json (write-ups only from inside
 * the workspace), and delete moving the file to the Trash (never out of the workspace).
 */
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, rename, utimes, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {loadServices, rejection} from './_harness.mjs';

console.log = () => {};
console.info = () => {};
console.error = () => {};
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');

const workspace = await mkdtemp(path.join(os.tmpdir(), 'studio-workspace-'));
const trash = path.join(workspace, 'trash');
process.env.STUDIO_WORKSPACE = workspace;
process.env.STUDIO_TRASH_DIR = trash;

const MB = 1024 * 1024;
const old = new Date(Date.now() - 60_000);
async function video(relative, size = 2 * MB, settled = true) {
  const file = path.join(workspace, relative);
  await mkdir(path.dirname(file), {recursive: true});
  await writeFile(file, Buffer.alloc(size));
  if (settled) await utimes(file, old, old);
  return file;
}

const review = 'channel-shorts/reviews/2026-12-07';
await video(`${review}/01-rdj-peace.mp4`);
await video(`${review}/02-jumanji-drums.mp4`);
await writeFile(
  path.join(workspace, review, 'plan.json'),
  JSON.stringify([
    {
      file: '/elsewhere/01-rdj-peace.mp4',
      title: 'RDJ makes PEACE',
      description: 'Rome.\n\n#rdj #peace',
      tags: ['rdj'],
      video_id: 'abcdefghijk',
      source: ['https://www.youtube.com/watch?v=t70DxTOC1ns&t=10s', 'not a link'],
      channel: '@examplechannel',
    },
  ]),
);
await video('channel-shorts/out/movie-shorts/03-thor-rabbit-4k.mp4');
await video('channel-shorts/out/movie-shorts/03-thor-rabbit_preview.mp4');
await video('channel-shorts/videos/jumanji-drums/enh.mp4');
await mkdir(path.join(workspace, 'channel-shorts/videos/rdj-peace'), {recursive: true});
await writeFile(
  path.join(workspace, 'channel-shorts/videos/jumanji-drums/publish.md'),
  '## Title options\n\n1. First title\n2. The Jumanji CAST on drums\n\nMy pick: #2\n\n## Description\n\nDrums.\n\nDisclaimer: clips belong to their owners.\n\n## Tags\n\njumanji, drums\n\n## Source\n\n- TikTok: https://www.tiktok.com/@fan/video/123\n',
);
await writeFile(
  path.join(workspace, 'channel-shorts/disclaimer.txt'),
  'Disclaimer: clips belong to their owners.\n',
);
await video(`${review}/tiny.mp4`, 1000);
await video(`${review}/still-rendering.mp4`, 2 * MB, false);
await video('channel-shorts/reviews/2026-12-06/rejected/bad.mp4');
await video('analysis/swiperadar/videos/source.mp4');
await mkdir(path.join(workspace, 'channel-shorts/styles'), {recursive: true});
await writeFile(path.join(workspace, 'channel-shorts/styles/cinevault.md'), '# Cine Vault style');
await writeFile(
  path.join(workspace, 'channel-shorts/styles/styles.json'),
  JSON.stringify({
    styles: [
      {
        id: 'cinevault',
        name: 'Cine Vault style',
        from: '@cinevault.mp4',
        spec: 'channel-shorts/styles/cinevault.md',
        analysis: 'channel-shorts/styles',
        outputs: ['channel-shorts/reviews'],
      },
      {
        id: 'escape',
        name: 'Escape',
        spec: '../../../../etc/hosts',
        analysis: '../../../../etc',
        outputs: ['/etc'],
      },
      {name: 'No id'},
    ],
  }),
);

const {services, query} = await loadServices(
  'library',
  "export {syncLibrary, libraryView, previewGroups, updateVideos, createBucket, deleteBucket, videoFile, uploadRecords, libraryTotals, bucketCards} from './services/library.service.ts'; export {contentStyles} from './services/content-styles.service.ts';",
);
const {
  syncLibrary,
  libraryView,
  previewGroups,
  updateVideos,
  createBucket,
  deleteBucket,
  videoFile,
  uploadRecords,
  contentStyles,
  libraryTotals,
  bucketCards,
} = services;

await syncLibrary(true);
let view = await libraryView();
const names = view.videos.map(item => item.name).sort();
assert.deepEqual(names, ['01-rdj-peace.mp4', '02-jumanji-drums.mp4', '03-thor-rabbit-4k.mp4']);

const rdj = view.videos.find(item => item.name === '01-rdj-peace.mp4');
assert.equal(rdj.title, 'RDJ makes PEACE');
assert.equal(rdj.folder, review);
assert.deepEqual(
  rdj.sources,
  ['https://www.youtube.com/watch?v=t70DxTOC1ns&t=10s'],
  'plan source links',
);
assert.deepEqual(rdj.posting, {
  status: 'uploaded',
  videoId: 'abcdefghijk',
  url: 'https://youtube.com/shorts/abcdefghijk',
  publishAt: null,
  scheduled: false,
});
// Every description ends with the disclaimer, after the hashtags, and only once.
assert.equal(rdj.description, 'Rome.\n\n#rdj #peace\n\nDisclaimer: clips belong to their owners.');
const drums = view.videos.find(item => item.name === '02-jumanji-drums.mp4');
assert.equal(drums.description, 'Drums.\n\nDisclaimer: clips belong to their owners.');
const bare = view.videos.find(item => item.name === '03-thor-rabbit-4k.mp4');
assert.equal(bare.description, 'Disclaimer: clips belong to their owners.', 'even with no plan');
assert.equal(drums.title, 'The Jumanji CAST on drums', 'publish.md in videos/<slug>/ with My pick');
assert.deepEqual(drums.tags, ['jumanji', 'drums']);
assert.equal(rdj.channel, '@examplechannel', 'plan entry channel');
assert.equal(drums.channel, '', 'no channel named');
assert.deepEqual(drums.sources, ['https://www.tiktok.com/@fan/video/123'], 'publish.md ## Source');
const thor = view.videos.find(item => item.name === '03-thor-rabbit-4k.mp4');
assert.equal(thor.title, 'Thor rabbit 4k');
assert.equal(thor.posting.status, 'not-posted');

// The sidebar's numbers: 3 finals, 2 previews, 5 files of 2 MB each.
assert.deepEqual(await libraryTotals(), {
  buckets: [],
  finals: 3,
  previews: 2,
  files: 5,
  bytes: 10 * MB,
});

const previews = await previewGroups();
const previewNames = previews.flatMap(group => group.videos.map(item => item.name)).sort();
assert.deepEqual(previewNames, ['03-thor-rabbit_preview.mp4', 'enh.mp4']);
assert.equal(previews.find(group => group.folder.endsWith('jumanji-drums')).hasFinal, true);

// Buckets, posting and archive.
await createBucket({name: 'Example Channel'});
assert.equal((await rejection(() => createBucket({name: 'Example Channel'}))).status, 400);
view = await libraryView();
const bucket = view.buckets[0];
await updateVideos({ids: [thor.id, drums.id], action: 'bucket', bucketId: bucket.id});
await updateVideos({ids: [thor.id], action: 'posted', channel: '  Cine Vault  '});
await updateVideos({ids: [drums.id], action: 'archive'});
view = await libraryView();
// Posting files the video in a bucket named after the channel, made the first time.
assert.equal(view.buckets.find(item => item.id === bucket.id).count, 1);
const channelBucket = view.buckets.find(item => item.name === 'Cine Vault');
assert.ok(channelBucket, 'posting makes the channel bucket');
assert.equal(channelBucket.count, 1);
assert.equal(view.videos.find(item => item.id === thor.id).bucketId, channelBucket.id);
await updateVideos({ids: [thor.id], action: 'posted', channel: 'cine vault'});
view = await libraryView();
assert.equal(view.buckets.filter(item => /cine vault/i.test(item.name)).length, 1, 'reused');
assert.deepEqual(
  (await libraryTotals()).buckets.map(item => [item.name, item.count]).sort(),
  [
    ['Cine Vault', 1],
    ['Example Channel', 0],
  ],
  'the sidebar counts leave archived videos out',
);
// The Buckets page: a card per bucket by name, then Unsorted; archived finals aren't counted.
assert.deepEqual(
  (await bucketCards()).map(card => [card.name, card.videos, card.posted, card.posterIds.length]),
  [
    ['Cine Vault', 1, 1, 1],
    ['Example Channel', 0, 0, 0],
    ['Unsorted', 1, 1, 1], // the RDJ final, uploaded per its plan entry
  ],
);
assert.equal((await bucketCards()).at(-1).id, 'unsorted');
assert.deepEqual(
  view.postedChannels.map(name => name.toLowerCase()),
  ['cine vault'],
);
const thorNow = view.videos.find(item => item.id === thor.id);
assert.equal(thorNow.posting.status, 'posted');
assert.equal(thorNow.posting.channel.toLowerCase(), 'cine vault');
assert.equal(view.videos.find(item => item.id === drums.id).archived, true);
assert.equal(
  (await rejection(() => updateVideos({ids: [thor.id], action: 'posted', channel: ' '}))).status,
  400,
);
assert.equal((await rejection(() => updateVideos({ids: ['nope'], action: 'archive'}))).status, 400);
assert.equal(
  (await rejection(() => updateVideos({ids: [thor.id], action: 'explode'}))).status,
  400,
);
// Upload records: the plan's uploaded video and the one marked posted, nothing else.
const records = await uploadRecords();
assert.deepEqual(records.map(record => record.video.name).sort(), [
  '01-rdj-peace.mp4',
  '03-thor-rabbit-4k.mp4',
]);
assert.ok(records.find(record => record.video.id === thor.id).at, 'posted records carry a time');
assert.ok(
  records.every(record => record.channelId === null),
  'no connected channel matches, so no record is tied to one',
);

// Content styles: named entries only; nothing read or counted outside the workspace.
const styles = await contentStyles();
assert.deepEqual(
  styles.map(style => style.id),
  ['cinevault', 'escape'],
);
assert.equal(styles[0].spec, '# Cine Vault style');
assert.equal(styles[0].finals, 2);
assert.equal(styles[0].analysisPath, 'channel-shorts/styles');
assert.equal(styles[1].spec, '');
assert.equal(styles[1].analysisPath, '', 'no analysis folder outside the workspace');
assert.equal(styles[1].finals, 0);

await deleteBucket(bucket.id);
view = await libraryView();
assert.equal(
  view.videos.find(item => item.id === drums.id).bucketId,
  null,
  'videos outlive their bucket',
);

// A moved file keeps its row (and its posting record).
const from = path.join(workspace, 'channel-shorts/out/movie-shorts/03-thor-rabbit-4k.mp4');
const to = path.join(workspace, 'channel-shorts/reviews/2026-12-08/03-thor-rabbit-4k.mp4');
await mkdir(path.dirname(to), {recursive: true});
await rename(from, to);
await syncLibrary(true);
view = await libraryView();
const moved = view.videos.find(item => item.id === thor.id);
assert.equal(moved.folder, 'channel-shorts/reviews/2026-12-08');
assert.equal(moved.posting.status, 'posted');
assert.equal((await videoFile(thor.id)).path, to);

// Delete moves the file to the Trash and forgets it.
await updateVideos({ids: [thor.id], action: 'trash'});
assert.equal(existsSync(to), false);
assert.equal(existsSync(path.join(trash, '03-thor-rabbit-4k.mp4')), true);
assert.equal((await query('SELECT id FROM library_videos WHERE id = ?', [thor.id])).length, 0);

// A row whose path is outside the workspace is never streamed or moved.
await query("UPDATE library_videos SET path = '/etc/hosts' WHERE id = ?", [rdj.id]);
assert.equal((await rejection(() => videoFile(rdj.id))).status, 404);
assert.equal((await rejection(() => updateVideos({ids: [rdj.id], action: 'trash'}))).status, 403);
assert.equal(existsSync('/etc/hosts'), true);

process.stdout.write('library: all checks passed\n');
