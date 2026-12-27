/**
 * Channel analytics (services/analytics.service.ts) on a SQLite database with the real migrations,
 * against a simulated Google and YouTube Analytics: the range ends on the latest day YouTube has,
 * missing days are zero, the period before is compared, Shorts views are split out (or left out
 * when YouTube refuses the split), the API being switched off names the project to turn it on in,
 * and the range is read safely.
 */
import assert from 'node:assert/strict';
import {loadServices, rejection, makeSecretsDir} from './_harness.mjs';

console.log = () => {};
console.info = () => {};
console.warn = () => {};
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
await makeSecretsDir();

const readonly = 'https://www.googleapis.com/auth/youtube.readonly';
// What the simulated Analytics API does: 'ok', 'disabled' (403 for every query), or 'no-split'
// (400 for the content-type query only).
const analytics = {mode: 'ok'};
const queries = [];
const today = '2026-12-06';
// Figures up to Dec 3: YouTube is three days behind. Dec 1 has no row (no views that day).
const figures = {
  '2026-11-30': [100, 50, 30, 4, 3, 1],
  '2026-12-02': [300, 120, 24, 9, 5, 0],
  '2026-12-03': [200, 90, 27, 6, 1, 2],
  // In the period before the 7-day range.
  '2026-11-26': [80, 40, 30, 1, 0, 0],
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {status});
globalThis.fetch = async url => {
  const href = String(url);
  if (href.endsWith('/token'))
    return json({access_token: 'access', expires_in: 3600, scope: readonly});
  if (href.includes('youtube/v3/channels'))
    return json({
      items: [
        {
          id: 'UC_main',
          snippet: {title: 'Main', thumbnails: {}},
          statistics: {subscriberCount: '10'},
          contentDetails: {relatedPlaylists: {uploads: 'UU_main'}},
        },
      ],
    });
  if (href.startsWith('https://youtubeanalytics.googleapis.com/v2/reports')) {
    const params = new URL(href).searchParams;
    queries.push(Object.fromEntries(params));
    if (analytics.mode === 'disabled')
      return json(
        {
          error: {
            code: 403,
            message:
              'YouTube Analytics API has not been used in project 4242 before or it is disabled.',
          },
        },
        403,
      );
    const days = Object.entries(figures).sort(([a], [b]) => a.localeCompare(b));
    if (params.get('dimensions') === 'day')
      return json({
        columnHeaders: params
          .get('metrics')
          .split(',')
          .reduce((headers, name) => [...headers, {name}], [{name: 'day'}]),
        rows: days.map(([day, values]) => [day, ...values]),
      });
    if (analytics.mode === 'no-split') return json({error: {code: 400, message: 'no'}}, 400);
    // Shorts get 60% of each day's views and watch time, everything else the rest.
    return json({
      columnHeaders: [
        {name: 'day'},
        {name: 'creatorContentType'},
        {name: 'views'},
        {name: 'estimatedMinutesWatched'},
      ],
      rows: days.flatMap(([day, [views, minutes]]) => [
        [day, 'shorts', views * 0.6, minutes * 0.6],
        [day, 'videoOnDemand', views * 0.4, minutes * 0.4],
      ]),
    });
  }
  throw new Error('Unexpected request ' + href);
};

const {services: s} = await loadServices(
  'analytics',
  "export {saveConnection, listChannelRows} from './services/channels.service.ts';" +
    "export {channelAnalytics, readRange, addDays} from './services/analytics.service.ts';",
);
await s.saveConnection({refreshToken: 'refresh', grantedScope: readonly, source: 'device'});
const [{id}] = await s.listChannelRows();
const now = new Date(today + 'T18:00:00Z');

// The range is 7, 28 or 90 days; anything else is 28.
assert.equal(s.readRange('7'), 7);
assert.equal(s.readRange(90), 90);
assert.equal(s.readRange('1000'), 28);
assert.equal(s.readRange(undefined), 28);
assert.equal(s.addDays('2026-12-01', -1), '2026-11-30');
assert.equal(s.addDays('2026-02-28', 1), '2026-03-01');

// The last 7 days YouTube has: Nov 27 – Dec 3, every day present, newest last.
const week = await s.channelAnalytics(id, '7', now);
assert.equal(week.state, 'ready');
assert.equal(week.startDay, '2026-11-27');
assert.equal(week.endDay, '2026-12-03', 'ends on the latest day with figures');
assert.equal(week.days.length, 7);
assert.equal(week.days.find(day => day.day === '2026-12-01').views, 0, 'a missing day is zero');
// One query each, reaching back two ranges plus the lag, read-only.
const [first] = queries;
assert.equal(first.ids, 'channel==MINE');
assert.equal(first.startDate, '2026-11-19');
assert.equal(first.endDate, today);
assert.equal(queries.length, 2);

// Totals: views, hours, view-weighted average duration, likes, net subscribers.
assert.equal(week.totals.views, 600);
assert.ok(Math.abs(week.totals.watchHours - 260 / 60) < 1e-9);
assert.equal(week.totals.averageViewDuration, Math.round((260 * 60) / 600));
assert.equal(week.totals.likes, 19);
assert.equal(week.totals.netSubscribers, 9 - 3);
assert.equal(week.days.find(day => day.day === '2026-12-03').netSubscribers, -1);
// The 7 days before (Nov 20 – 26) for comparison.
assert.equal(week.previous.views, 80);
assert.equal(week.previous.netSubscribers, 0);

// Shorts views are split out of each day.
assert.equal(week.split, true);
assert.equal(week.totals.shortsViews, 360);
assert.equal(week.days.find(day => day.day === '2026-12-02').otherViews, 120);

// When YouTube won't split by content type, the totals still show.
analytics.mode = 'no-split';
const unsplit = await s.channelAnalytics(id, '28', now);
assert.equal(unsplit.state, 'ready');
assert.equal(unsplit.split, false);
assert.equal(unsplit.totals.shortsViews, null);
assert.equal(unsplit.days[0].shortsViews, null);
assert.equal(unsplit.days.length, 28);

// The API switched off: the page gets the project and the link to turn it on.
analytics.mode = 'disabled';
const off = await s.channelAnalytics(id, '90', now);
assert.equal(off.state, 'disabled');
assert.equal(off.project, '4242');
assert.equal(
  off.enableUrl,
  'https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com?project=4242',
);
assert.equal(off.range, 90);

// A channel that isn't connected is a 404.
assert.equal((await rejection(() => s.channelAnalytics('not-a-channel', '7', now))).status, 404);
assert.equal(
  (await rejection(() => s.channelAnalytics(crypto.randomUUID(), '7', now))).status,
  404,
);

process.stdout.write('analytics: all checks passed\n');
