/**
 * Go-live times for `pnpm upload` and `pnpm reschedule`: the first at `--at` (local time, e.g.
 * 2026-12-11T12:00), each next one `--every` later ("2h", "90m", "4h30m"), and a printable form.
 */

/** "2h", "90m" or "1h30m" in milliseconds. */
export function gap(text) {
  const match = text.match(/^(?:(\d+)h)?(?:(\d+)m)?$/);
  const ms = match ? (Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0)) * 60_000 : 0;
  if (!ms) throw new Error(`--every needs a gap like 2h or 90m, not “${text}”.`);
  return ms;
}

/** `count` go-live times (ISO) from `at`, `every` apart; nulls when `at` is not given. */
export function schedule(count, at, every) {
  if (!at) return Array(count).fill(null);
  const first = new Date(at).getTime();
  if (Number.isNaN(first)) throw new Error(`--at needs a time like 2026-12-11T12:00.`);
  const step = gap(every);
  return Array.from({length: count}, (_, i) => new Date(first + i * step).toISOString());
}

/** An ISO time as "Dec 14, 2026, 11:00 PM", or "now" for none. */
export const when = iso =>
  iso ? new Date(iso).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'}) : 'now';
