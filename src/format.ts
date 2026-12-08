// New in maia-ui, 8 Dec 2026: the small words-for-numbers that ozo and Starfield both wrote many times over (ago,
// durations, clock and date, percent, plural). Pure; times in ms since 1970 or ISO text; '—' where there is no value.
// Byte sizes are formatBytes (Charts).

type When = number | string | Date | null | undefined;

/** ms since 1970 for a time, or NaN. */
export const toMs = (t: When): number => (t == null || t === '' ? NaN : t instanceof Date ? t.getTime() : typeof t === 'number' ? t : Date.parse(t));
const pad2 = (n: number) => String(n).padStart(2, '0');
const DASH = '—';

/** "just now", "12 min ago", "3 h ago" (under two days), "4 d ago". With `seconds`, under a minute reads "40 s ago". */
export function timeAgo(t: When, now = Date.now(), { seconds = false }: { seconds?: boolean } = {}): string {
  const ms = toMs(t);
  if (!Number.isFinite(ms) || (typeof t === 'number' && t === 0)) return DASH;
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (seconds && s < 60) return `${s} s ago`;
  const m = Math.round(s / 60);
  if (m < 2) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

/** An age without "ago": "now", "12 min", "3 h" (under two days), "4 d". */
export function shortAge(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return DASH;
  const m = Math.round(ms / 60_000);
  if (m < 1) return 'now';
  if (m < 60) return `${m} min`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h` : `${Math.round(h / 24)} d`;
}

/** A length of time in seconds: "42 s", "3 min 5 s", "2 h 10 min". `coarse` drops the seconds from a minute up. */
export function duration(seconds: number | null | undefined, { coarse = false }: { coarse?: boolean } = {}): string {
  if (seconds == null || !Number.isFinite(seconds)) return DASH;
  const s = Math.max(0, seconds);
  if (s < 60) return `${Math.round(s)} s`;
  const m = Math.floor(s / 60), h = Math.floor(m / 60);
  if (h) return `${h} h ${m % 60} min`;
  const rest = Math.round(s % 60);
  return coarse || !rest ? `${m} min` : `${m} min ${rest} s`;
}

/** The clock time, "18:01" (in the reader's own 12 or 24 hour form). */
export const clockTime = (t: When): string => {
  const ms = toMs(t);
  return Number.isFinite(ms) ? new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : DASH;
};

/** The local day as "2026-12-08". */
export const dayKey = (t: When = Date.now()): string => {
  const d = new Date(toMs(t));
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

/** A day key as "Today", "Yesterday" or "Fri 5 Dec". */
export function dayLabel(key: string, now = Date.now()): string {
  if (key === dayKey(now)) return 'Today';
  if (key === dayKey(now - 864e5)) return 'Yesterday';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y!, m! - 1, d!).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "6 Dec 18:01" (24 hour), with "≈ " in front when the time is approximate; '' when there is none. */
export function shortDateTime(t: When, approx = false): string {
  const ms = toMs(t);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  return `${approx ? '≈ ' : ''}${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** The date and time in the reader's own medium form ("8 Dec 2026, 18:01"); '' when there is none. */
export const dateTime = (t: When): string => {
  const ms = toMs(t);
  return Number.isFinite(ms) ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
};

/** The clock time for something from the last `withinH` hours (default 20), else the day and the clock time. */
export function recentTime(t: When, now = Date.now(), withinH = 20): string {
  const ms = toMs(t);
  if (!Number.isFinite(ms)) return DASH;
  const d = new Date(ms), hm = clockTime(ms);
  return now - ms > withinH * 3600_000 ? `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${hm}` : hm;
}

/** A share 0..1 as "42%". */
export const percent = (x: number | null | undefined, digits = 0): string =>
  x == null || !Number.isFinite(x) ? DASH : `${(x * 100).toFixed(digits)}%`;

/** "1 record", "3 records"; give `many` for an odd plural ("2 boxes"). */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
