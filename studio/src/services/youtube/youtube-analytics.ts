/**
 * YouTube Analytics API v2 reads over HTTPS: a channel's daily figures (views, watch time, view
 * duration, likes, subscribers) and its daily views by content type (Shorts or not). GET only; a
 * thin client with no database and no app rules. The API must be turned on in the Google Cloud
 * project of the token's client: when it isn't, the result says which project, so the app can
 * link to the switch. Errors carry an HTTP status and never include tokens.
 */
import 'server-only';
import {fail} from '@/lib/errors';
import {isRecord, type JsonObject} from '@/lib/validation';

const api = 'https://youtubeanalytics.googleapis.com/v2/reports';

/** One day of a channel's figures (YYYY-MM-DD, in YouTube's Pacific-time days). */
export type AnalyticsDay = {
  day: string;
  views: number;
  minutesWatched: number;
  /** Seconds. */
  averageViewDuration: number;
  likes: number;
  subscribersGained: number;
  subscribersLost: number;
};

/** One day's views and watch time from Shorts and from everything else. */
export type ContentTypeDay = {
  day: string;
  shortsViews: number;
  otherViews: number;
  shortsMinutes: number;
  otherMinutes: number;
};

/** A report, or the Google Cloud project where the API is switched off. */
export type AnalyticsResult<T> = {ok: true; rows: T[]} | {ok: false; disabledProject: string};

const record = (value: unknown): JsonObject => (isRecord(value) ? value : {});

/** Runs one report query; rows come back as arrays in `columnHeaders` order. */
async function report(
  accessToken: string,
  query: Record<string, string>,
): Promise<AnalyticsResult<Record<string, unknown>>> {
  const params = new URLSearchParams({ids: 'channel==MINE', ...query});
  let response: Response;
  try {
    response = await fetch(`${api}?${params}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      headers: {Authorization: 'Bearer ' + accessToken},
    });
  } catch {
    fail('Could not reach YouTube Analytics. Please try again.', 502);
  }
  const body = record(await response.json().catch(() => ({})));
  if (response.status === 401) fail('YouTube access for this channel ended. Reconnect it.', 401);
  if (response.status === 403) {
    // Google says "...has not been used in project 123 before or it is disabled...".
    const message = String(record(body.error).message ?? '');
    const project = /project (\d+)/.exec(message)?.[1];
    if (project && /disabled|not been used/.test(message)) {
      return {ok: false, disabledProject: project};
    }
    fail('YouTube Analytics refused the request (quota or permission).', 502);
  }
  if (response.status === 400) fail('YouTube Analytics did not accept the query.', 502);
  if (!response.ok) fail('YouTube Analytics could not answer. Please try again.', 502);
  const columns = (Array.isArray(body.columnHeaders) ? body.columnHeaders : []).map(header =>
    String(record(header).name ?? ''),
  );
  const rows = (Array.isArray(body.rows) ? body.rows : []).map(row => {
    const values = Array.isArray(row) ? row : [];
    return Object.fromEntries(columns.map((name, index) => [name, values[index]]));
  });
  return {ok: true, rows};
}

const number = (value: unknown) => (typeof value === 'number' ? value : Number(value) || 0);

/** The channel's figures for each day from `startDate` to `endDate` (YYYY-MM-DD, inclusive). */
export async function dailyFigures(
  accessToken: string,
  startDate: string,
  endDate: string,
): Promise<AnalyticsResult<AnalyticsDay>> {
  const result = await report(accessToken, {
    startDate,
    endDate,
    dimensions: 'day',
    sort: 'day',
    metrics:
      'views,estimatedMinutesWatched,averageViewDuration,likes,subscribersGained,subscribersLost',
  });
  if (!result.ok) return result;
  return {
    ok: true,
    rows: result.rows.map(row => ({
      day: String(row.day ?? ''),
      views: number(row.views),
      minutesWatched: number(row.estimatedMinutesWatched),
      averageViewDuration: number(row.averageViewDuration),
      likes: number(row.likes),
      subscribersGained: number(row.subscribersGained),
      subscribersLost: number(row.subscribersLost),
    })),
  };
}

/** Each day's views and watch time split into Shorts and everything else (videos, live). */
export async function dailyByContentType(
  accessToken: string,
  startDate: string,
  endDate: string,
): Promise<AnalyticsResult<ContentTypeDay>> {
  const result = await report(accessToken, {
    startDate,
    endDate,
    dimensions: 'day,creatorContentType',
    sort: 'day',
    metrics: 'views,estimatedMinutesWatched',
  });
  if (!result.ok) return result;
  const days = new Map<string, ContentTypeDay>();
  for (const row of result.rows) {
    const day = String(row.day ?? '');
    const entry = days.get(day) ?? {
      day,
      shortsViews: 0,
      otherViews: 0,
      shortsMinutes: 0,
      otherMinutes: 0,
    };
    // YouTube answers "shorts", "videoOnDemand", "liveStream", … (the docs write them in capitals).
    const shorts = String(row.creatorContentType ?? '').toLowerCase() === 'shorts';
    entry[shorts ? 'shortsViews' : 'otherViews'] += number(row.views);
    entry[shorts ? 'shortsMinutes' : 'otherMinutes'] += number(row.estimatedMinutesWatched);
    days.set(day, entry);
  }
  return {ok: true, rows: [...days.values()]};
}
