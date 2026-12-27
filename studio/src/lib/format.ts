/**
 * How values are shown in the app: one formatter per kind, so the same value reads the same on
 * every screen.
 */

/** The message of a failed action, for showing to the owner. */
export function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : 'Something went wrong.';
}

/** A date and time, short: "Dec 6, 2026, 6:00 PM". */
export function formatDateTime(value: string | Date) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** The letter shown in the account avatar. */
export function initialOf(name: string) {
  return (name[0] || 'O').toUpperCase();
}

/** The local calendar day (YYYY-MM-DD) of a moment. */
export function localDay(value: number | string | Date = Date.now()) {
  const date = new Date(value);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A video's length: "0:45", "12:03", "1:02:09". */
export function formatDuration(seconds: number) {
  const pad = (part: number) => String(part).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
}

/** A per-day rate: "3", "1.4", "0". */
export function formatRate(value: number) {
  return new Intl.NumberFormat(undefined, {maximumFractionDigits: 1}).format(value);
}

/** A calendar day (YYYY-MM-DD), short: "Dec 9" (with the year when it isn't this year). */
export function formatDay(day: string) {
  const date = new Date(day + 'T12:00:00');
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

/** How far a moment is from now: "in 3 h", "in 2 days", "5 min ago", "3 days ago". */
export function formatRelative(value: string, now = Date.now()) {
  const diff = Date.parse(value) - now;
  const minutes = Math.round(Math.abs(diff) / 60000);
  const text =
    minutes < 1
      ? 'now'
      : minutes < 60
        ? `${minutes} min`
        : minutes < 48 * 60
          ? `${Math.round(minutes / 60)} h`
          : `${Math.round(minutes / 1440)} days`;
  if (text === 'now') return 'just now';
  return diff > 0 ? `in ${text}` : `${text} ago`;
}

/** A count, short: 950, 12.4K, 1.2M. */
export function formatCount(value: number) {
  return new Intl.NumberFormat(undefined, {notation: 'compact', maximumFractionDigits: 1}).format(
    value,
  );
}

/** How many videos a channel posts a day: "1 video a day", "6 videos a day". */
export function formatPerDay(videos: number) {
  return videos === 1 ? '1 video a day' : `${videos} videos a day`;
}

/** The time of day of a moment: "6:00 PM". */
export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
}

/** A whole number with separators: "12,408". */
export function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, {maximumFractionDigits: 0}).format(value);
}

/** Hours, short: "0.4", "12", "1.2K". */
export function formatHours(value: number) {
  if (value >= 1000) return formatCount(value);
  return new Intl.NumberFormat(undefined, {maximumFractionDigits: value < 10 ? 1 : 0}).format(
    value,
  );
}

/** A signed whole number: "+12", "−3", "0". */
export function formatSigned(value: number) {
  if (value > 0) return `+${formatNumber(value)}`;
  if (value < 0) return `−${formatNumber(-value)}`;
  return '0';
}

/** How much a value changed from the period before: "+12%", "−8%", "New" (from zero). */
export function formatChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? '0%' : 'New';
  const percent = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return percent > 0 ? `+${percent}%` : percent < 0 ? `−${-percent}%` : '0%';
}

/** A YYYY-MM-DD day with the weekday: "Fri, Dec 4". */
export function formatDayLong(day: string) {
  return new Date(day + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** A file size: "820 KB", "14.2 MB", "1.3 GB". */
export function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${new Intl.NumberFormat(undefined, {maximumFractionDigits: unit > 1 ? 1 : 0}).format(value)} ${units[unit]}`;
}

/** A video's resolution by its short side: "2160p", "1080p" ("" when unknown). */
export function formatQuality(width: number | null, height: number | null) {
  return width && height ? `${Math.min(width, height)}p` : '';
}

/** The sites footage comes from, by host. */
const sites: Record<string, string> = {
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'tiktok.com': 'TikTok',
  'instagram.com': 'Instagram',
  'x.com': 'X',
  'twitter.com': 'X',
  'reddit.com': 'Reddit',
  'facebook.com': 'Facebook',
};

/** Where a link goes, in a word or two: the site and, when the link names it, the account ("TikTok · @etalkctv"). */
export function formatSource(url: string) {
  try {
    const link = new URL(url);
    const host = link.hostname.replace(/^(www|m|vm|vt)\./, '');
    const site = sites[host] ?? host;
    const [first = ''] = link.pathname.split('/').filter(Boolean);
    if (first.startsWith('@')) return `${site} · ${first}`;
    // On X the account is the first part of a post's address, without the @.
    if (site === 'X' && link.pathname.includes('/status/') && first !== 'i')
      return `${site} · @${first}`;
    return site;
  } catch {
    return url;
  }
}
