/**
 * A channel's day-by-day analytics, read live from YouTube Analytics (never stored): views (split
 * into Shorts and long-form when YouTube allows), watch time, likes and net subscribers for the
 * last 7, 28 or 90 days, with the period before for comparison. YouTube adds each day's figures 2–3
 * days late, so the range ends on the latest day it has. When the API is switched off in the
 * token's Google Cloud project, the result says where to turn it on.
 */
import 'server-only';
import {cache} from 'react';
import {AppError, errorStatus} from '@/lib/errors';
import type {AnalyticsDaySummary, AnalyticsRange, AnalyticsTotals, ChannelAnalytics} from '@/types';
import {accessToken, channelRow} from './channels.service';
import {
  dailyByContentType,
  dailyFigures,
  type AnalyticsDay,
  type ContentTypeDay,
} from './youtube/youtube-analytics';

const file = 'src/services/analytics.service.ts';
const ranges: AnalyticsRange[] = [7, 28, 90];
/** How many days late YouTube may be: the query reaches this far past a full range. */
const lagDays = 3;

/** The range asked for (7, 28 or 90 days), else 28. */
export function readRange(value: unknown): AnalyticsRange {
  const days = Number(value);
  return ranges.find(range => range === days) ?? 28;
}

/** The YYYY-MM-DD day `offset` days from `day`. */
export function addDays(day: string, offset: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

/** Every day from `start` to `end`, inclusive. */
function daysBetween(start: string, end: string) {
  const days: string[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}

/** The days' figures added up; average view duration is weighted by views. */
export function totalsOf(days: AnalyticsDaySummary[], split: boolean): AnalyticsTotals {
  const sum = (pick: (day: AnalyticsDaySummary) => number) =>
    days.reduce((total, day) => total + pick(day), 0);
  const views = sum(day => day.views);
  const watchHours = sum(day => day.watchHours);
  return {
    views,
    watchHours,
    averageViewDuration: views ? Math.round((watchHours * 3600) / views) : 0,
    likes: sum(day => day.likes),
    netSubscribers: sum(day => day.netSubscribers),
    shortsViews: split ? sum(day => day.shortsViews ?? 0) : null,
  };
}

/**
 * Lines the figures up day by day from `start` to `end` (days YouTube has no row for are zero)
 * and adds each day's Shorts split when there is one.
 */
export function dailySummaries(
  start: string,
  end: string,
  figures: AnalyticsDay[],
  byType: ContentTypeDay[] | null,
): AnalyticsDaySummary[] {
  const figuresOf = new Map(figures.map(row => [row.day, row]));
  const typesOf = new Map((byType ?? []).map(row => [row.day, row]));
  return daysBetween(start, end).map(day => {
    const row = figuresOf.get(day);
    const types = typesOf.get(day);
    return {
      day,
      views: row?.views ?? 0,
      shortsViews: byType ? (types?.shortsViews ?? 0) : null,
      otherViews: byType ? (types?.otherViews ?? 0) : null,
      watchHours: (row?.minutesWatched ?? 0) / 60,
      likes: row?.likes ?? 0,
      netSubscribers: (row?.subscribersGained ?? 0) - (row?.subscribersLost ?? 0),
    };
  });
}

/** The split by content type, or null when YouTube won't give it for this channel. */
async function splitOrNull(token: string, start: string, end: string) {
  try {
    return await dailyByContentType(token, start, end);
  } catch (error) {
    // The split is extra: without it the page still shows totals.
    if (!(error instanceof AppError) || error.status !== 502) throw error;
    console.warn(`[ANALYTICS] Content type split failed - upstream rejected | file: ${file}`);
    return null;
  }
}

/** A channel's analytics for the range (cached per request). */
const analyticsOf = cache(
  async (id: string, range: AnalyticsRange, today: string): Promise<ChannelAnalytics> => {
    const row = await channelRow(id);
    console.info(`[ANALYTICS] Report requested | file: ${file}`);
    // Two full ranges (now and before) plus YouTube's lag, in one query each.
    const queryStart = addDays(today, -(2 * range + lagDays));
    try {
      const token = await accessToken(row);
      const [figures, byType] = await Promise.all([
        dailyFigures(token, queryStart, today),
        splitOrNull(token, queryStart, today),
      ]);
      if (!figures.ok) {
        console.warn(`[ANALYTICS] Report failed - api disabled | file: ${file}`);
        return {
          state: 'disabled',
          range,
          project: figures.disabledProject,
          enableUrl: `https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com?project=${figures.disabledProject}`,
        };
      }
      const split = byType?.ok ? byType.rows : null;
      // The range ends on the latest day YouTube has figures for.
      const latest = figures.rows.reduce((max, day) => (day.day > max ? day.day : max), '');
      const endDay = latest || addDays(today, -lagDays);
      const startDay = addDays(endDay, -(range - 1));
      const days = dailySummaries(startDay, endDay, figures.rows, split);
      const before = dailySummaries(
        addDays(startDay, -range),
        addDays(startDay, -1),
        figures.rows,
        split,
      );
      console.info(`[ANALYTICS] Report succeeded | file: ${file}`);
      return {
        state: 'ready',
        range,
        startDay,
        endDay,
        days,
        totals: totalsOf(days, !!split),
        previous: totalsOf(before, !!split),
        split: !!split,
      };
    } catch (error) {
      if (!errorStatus(error)) throw error;
      console.warn(`[ANALYTICS] Report failed - ${errorStatus(error)} | file: ${file}`);
      return {state: 'unavailable', range, problem: (error as Error).message};
    }
  },
);

/** A channel's analytics for the last 7, 28 or 90 days (404 when it isn't connected). */
export function channelAnalytics(id: unknown, range: unknown, now = new Date()) {
  return analyticsOf(
    typeof id === 'string' ? id : '',
    readRange(range),
    now.toISOString().slice(0, 10),
  );
}
