// Calendar is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Calendar is new in maia-ui (15 Dec 2026).
// Calendar: a month grid for picking a day or a range, with marks (dots and count badges) and heat (days shaded by their
// count), a month and year jump and full keyboard support. WeekStrip: one week in a row. DatePicker: a field that opens a
// Calendar in a glass popover. In the holo dock style: hairlines rather than fills, the spectrum edge on the selected
// day and the focus ring, calm motion and a still path under reduced motion, Calm and Performance mode.
// Days are local 'YYYY-MM-DD' strings throughout. The date maths runs at UTC noon, so a daylight saving change never
// shifts a day; it is plain data (calendarDates) and safe on a server.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconButton, PillButton } from './Buttons';
import { ChevronUpIcon, CloseIcon } from './Icons';
import { placePanel, portalTarget } from './PanelPortal';
import { inside } from '../inside';

/* Date maths (pure) ------------------------------------------------------- */

/** The first day of the week: 0 Sunday, 1 Monday, 6 Saturday. */
export type WeekStart = 0 | 1 | 6;

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (y: number, m: number, d: number) => `${String(y).padStart(4, '0')}-${pad(m + 1)}-${pad(d)}`;
const parseKey = (k: string): { y: number; m: number; d: number } => ({ y: Number(k.slice(0, 4)), m: Number(k.slice(5, 7)) - 1, d: Number(k.slice(8, 10)) });
const utcOf = (k: string) => { const { y, m, d } = parseKey(k); return Date.UTC(y, m, d, 12); };
const keyOfUtc = (t: number) => { const x = new Date(t); return toKey(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()); };
const isKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && keyOfUtc(utcOf(s)) === s;
const localKey = (d = new Date()) => toKey(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (k: string, n: number) => keyOfUtc(utcOf(k) + n * DAY);
const dayOfWeek = (k: string) => new Date(utcOf(k)).getUTCDay();
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const addMonths = (k: string, n: number) => {
  const { y, m, d } = parseKey(k);
  const t = y * 12 + m + n, ny = Math.floor(t / 12), nm = ((t % 12) + 12) % 12;
  return toKey(ny, nm, Math.min(d, daysInMonth(ny, nm)));
};
const startOfWeek = (k: string, ws: WeekStart) => addDays(k, -((dayOfWeek(k) - ws + 7) % 7));
const monthOf = (k: string) => `${k.slice(0, 7)}-01`;
function isoWeek(k: string): number {
  const t = utcOf(k), dow = (new Date(t).getUTCDay() + 6) % 7; // Monday 0
  const thu = t + (3 - dow) * DAY;
  const y = new Date(thu).getUTCFullYear();
  return Math.floor((thu - Date.UTC(y, 0, 1, 12)) / (7 * DAY)) + 1;
}
/** Always 6 rows of 7 (42 days), so the grid's height never jumps between months. */
const monthGrid = (month: string, ws: WeekStart) => { const first = startOfWeek(monthOf(month), ws); return Array.from({ length: 42 }, (_, i) => addDays(first, i)); };
const weekDays = (k: string, ws: WeekStart) => { const s = startOfWeek(k, ws); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
const clampKey = (k: string, min?: string, max?: string) => (min && k < min ? min : max && k > max ? max : k);
/** Format a day key with Intl options: the key's own day, whatever the time zone. */
function fmt(k: string, o: Intl.DateTimeFormatOptions, locale?: string) { return new Date(utcOf(k)).toLocaleDateString(locale, { ...o, timeZone: 'UTC' }); }
const weekdayNames = (ws: WeekStart, style: 'narrow' | 'short' | 'long' = 'short', locale?: string) => weekDays('2024-01-07', ws).map((k) => fmt(k, { weekday: style }, locale)); // a Sunday
const monthNames = (locale?: string) => Array.from({ length: 12 }, (_, m) => fmt(toKey(2024, m, 1), { month: 'long' }, locale));

type WeekInfo = { firstDay?: number };
type LocaleWithWeek = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };
/** The locale's first day of the week (Sunday, Monday or Saturday), from Intl.Locale week info where the engine has it;
 *  Monday (ISO-8601) when it doesn't, for other first days, and for a bad locale. With no locale, the runtime's own. */
function localeWeekStart(locale?: string): WeekStart {
  try {
    const tag = locale ?? (typeof navigator !== 'undefined' && navigator.language) ?? Intl.DateTimeFormat().resolvedOptions().locale;
    const loc = new Intl.Locale(tag || Intl.DateTimeFormat().resolvedOptions().locale) as LocaleWithWeek;
    const first = (typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo)?.firstDay; // 1 Monday .. 7 Sunday
    return first === 7 ? 0 : first === 6 ? 6 : 1;
  } catch {
    return 1;
  }
}

/** The calendar's date maths, for hosts and tests: day keys in, day keys out. */
export const calendarDates = {
  toKey, parseKey, isKey, localKey, addDays, addMonths, dayOfWeek, daysInMonth, startOfWeek, monthOf, isoWeek, monthGrid,
  weekDays, clampKey, fmt, weekdayNames, monthNames, localeWeekStart,
} as const;

/* Behaviour (pure, tested) ------------------------------------------------ */

/** How a mark is tinted: maia's status hues, or the accent. */
export type DayMarkTone = 'accent' | 'live' | 'info' | 'warn' | 'error';
/** A day's mark: a dot, or a count badge when `count` is set; `label` joins the day's name and shows on hover. */
export interface DayMark { count?: number; tone?: DayMarkTone; label?: string }
export interface DateRange { from?: string; to?: string }

/** Where a key press moves the cursor from day `k`: arrows a day or a week, Page Up/Down a month (with Shift a year),
 *  Home/End the start and end of the week. Kept inside min..max. Null for any other key. */
export function calendarMove(k: string, key: string, shift: boolean, ws: WeekStart, min?: string, max?: string): string | null {
  const to: Record<string, () => string> = {
    ArrowLeft: () => addDays(k, -1), ArrowRight: () => addDays(k, 1), ArrowUp: () => addDays(k, -7), ArrowDown: () => addDays(k, 7),
    PageUp: () => addMonths(k, shift ? -12 : -1), PageDown: () => addMonths(k, shift ? 12 : 1),
    Home: () => startOfWeek(k, ws), End: () => addDays(startOfWeek(k, ws), 6),
  };
  return to[key] ? clampKey(to[key]!(), min, max) : null;
}

/** A range pick: the first starts it, the second ends it (a day before the start swaps them), a third starts again. */
export function calendarRangePick(r: DateRange | undefined, k: string): DateRange {
  if (!r?.from || r.to) return { from: k };
  return k < r.from ? { from: k, to: r.from } : { from: r.from, to: k };
}

const inRange = (k: string, r?: DateRange) => !!r?.from && (k === r.from || (!!r.to && k >= r.from && k <= r.to));
const offLimits = (k: string, min?: string, max?: string) => (!!min && k < min) || (!!max && k > max);

/** Each day's share of the busiest day's count (0..1), when heat is on; 0 otherwise. */
export function calendarHeat(marks: Record<string, DayMark> | undefined, on?: boolean): (k: string) => number {
  if (!on || !marks) return () => 0;
  const most = Math.max(1, ...Object.values(marks).map((m) => m.count ?? 0));
  return (k) => (marks[k]?.count ?? 0) / most;
}
/** The shade a heat share is drawn at, as a CSS percentage (10% at the faintest, 50% at the busiest). */
export const calendarHeatShade = (h: number) => `${Math.round(10 + h * 40)}%`;

/** A day's full name for a screen reader, with its mark's label or count. */
export function calendarDayLabel(k: string, mark?: DayMark, locale?: string): string {
  const name = fmt(k, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, locale);
  return `${name}${mark?.label ? `, ${mark.label}` : mark?.count ? `, ${mark.count}` : ''}`;
}

/** Whether the previous (-1) or next (+1) month of `month` holds any day inside min..max. */
export function calendarCanStep(month: string, by: -1 | 1, min?: string, max?: string): boolean {
  const m = monthOf(month);
  return by < 0 ? !min || addDays(m, -1) >= min : !max || addMonths(m, 1) <= max;
}

/** Whether a whole month (year `y`, 0-based `m`) lies outside min..max, so the jump greys it out. */
export function calendarMonthOff(y: number, m: number, min?: string, max?: string): boolean {
  const first = toKey(y, m, 1), last = addDays(addMonths(first, 1), -1);
  return (!!min && last < min) || (!!max && first > max);
}

/** The week strip's title: "Dec 14 – Dec 20, 2026". */
export const weekStripLabel = (days: string[], locale?: string) =>
  `${fmt(days[0]!, { month: 'short', day: 'numeric' }, locale)} – ${fmt(days[days.length - 1]!, { month: 'short', day: 'numeric', year: 'numeric' }, locale)}`;

/** A day typed into the DatePicker: a real YYYY-MM-DD day, kept inside min..max; null for anything else. */
export function datePickerParse(text: string, min?: string, max?: string): string | null {
  const t = text.trim();
  return isKey(t) ? clampKey(t, min, max) : null;
}

/** What a key in the DatePicker's field does: open it, commit what was typed, close it, or nothing. */
export function datePickerKey(key: string, open: boolean, typed: boolean): 'open' | 'commit' | 'close' | null {
  if (key === 'ArrowDown' || key === 'ArrowUp') return 'open';
  if (key === 'Enter') return open && typed ? 'commit' : 'open';
  if (key === 'Escape') return open ? 'close' : null;
  if (key === 'Tab') return open ? 'close' : null;
  return null;
}

/* Pieces ------------------------------------------------------------------ */

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const useWeekStart = (ws: WeekStart | undefined, locale: string | undefined) => useMemo(() => ws ?? localeWeekStart(locale), [ws, locale]);
const Chevron = ({ dir }: { dir: 'left' | 'right' | 'down' }) => <ChevronUpIcon size={14} className={`calendar-chevron calendar-chevron-${dir}`} />;

function MarkView({ m }: { m: DayMark }) {
  const tone = m.tone ?? 'accent';
  if (m.count) return <span className="calendar-badge" data-tone={tone}>{m.count > 99 ? '99+' : m.count}</span>;
  return <span className="calendar-dot" data-tone={tone} />;
}

export interface CalendarProps {
  /** The chosen day, YYYY-MM-DD. */
  value?: string;
  onChange?: (day: string) => void;
  /** Range mode: pass a range and onRangeChange; the first pick sets `from`, the second `to`. */
  range?: DateRange;
  onRangeChange?: (r: DateRange) => void;
  /** The month shown (any day inside it). Left to the calendar when omitted. */
  month?: string;
  onMonthChange?: (monthFirstDay: string) => void;
  /** Dots and count badges per day; with `heat` each day is also shaded by its count. */
  marks?: Record<string, DayMark>;
  heat?: boolean;
  /** Draws a day's own content in place of its mark (a large calendar with chips per day). */
  renderDay?: (day: string) => ReactNode;
  min?: string;
  max?: string;
  /** First day of the week: 0 Sunday, 1 Monday, 6 Saturday. The locale's by default (Monday where the engine can't tell). */
  weekStart?: WeekStart;
  /** BCP 47 locale for names and labels and the default week start. The runtime's when omitted. */
  locale?: string;
  /** Today, YYYY-MM-DD. The local day by default (pass it so a server render and tests agree). */
  today?: string;
  size?: 'sm' | 'md' | 'lg';
  showWeekNumbers?: boolean;
  /** Stretch to the container's width (a sidebar column) and let the day cells share it. */
  fill?: boolean;
  onDayHover?: (day: string | null) => void;
  /** Called when focus moves to a day with the keyboard (a host can mirror the cursor). */
  onFocusDay?: (day: string) => void;
  className?: string;
  'aria-label'?: string;
}

interface GridProps extends CalendarProps { days: string[]; cursor: string; setCursor: (k: string) => void; viewMonth?: string; todayKey: string; ws: WeekStart }

function DayGrid(p: GridProps) {
  const { days, cursor, todayKey, viewMonth, marks, min, max, value, range, size = 'md', ws, locale } = p;
  const heat = useMemo(() => calendarHeat(marks, p.heat), [marks, p.heat]);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusNext = useRef(false);
  useEffect(() => { if (focusNext.current) { refs.current[cursor]?.focus(); focusNext.current = false; } }, [cursor, days]);
  const pick = (k: string) => {
    if (p.range !== undefined && p.onRangeChange) p.onRangeChange(calendarRangePick(range, k));
    else p.onChange?.(k);
  };
  const onKey = (e: KeyboardEvent, k: string) => {
    const to = calendarMove(k, e.key, e.shiftKey, ws, min, max);
    if (to) { e.preventDefault(); focusNext.current = true; p.setCursor(to); p.onFocusDay?.(to); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!offLimits(k, min, max)) pick(k); }
  };
  // One tab stop always: the cursor when it is on show and enabled, else the first enabled day shown.
  const stop = days.includes(cursor) && !offLimits(cursor, min, max) ? cursor : days.find((k) => !offLimits(k, min, max));
  const rows: string[][] = [];
  for (let i = 0; i < days.length; i += 7) rows.push(days.slice(i, i + 7));
  const names = weekdayNames(ws, size === 'sm' ? 'narrow' : 'short', locale);
  const long = weekdayNames(ws, 'long', locale);
  return (
    <div role="grid" aria-label={p['aria-label'] ?? 'Calendar'} className="calendar-grid" style={{ '--calendar-cols': p.showWeekNumbers ? 8 : 7 } as CSSProperties}>
      <div role="row" className="calendar-row calendar-head">
        {p.showWeekNumbers ? <span role="columnheader" className="calendar-week" aria-label="Week">Wk</span> : null}
        {names.map((n, i) => <span role="columnheader" key={i} className="calendar-dow" aria-label={long[i]}>{n}</span>)}
      </div>
      {rows.map((r) => (
        <div role="row" className="calendar-row" key={r[0]}>
          {p.showWeekNumbers ? <span role="rowheader" className="calendar-week" aria-label={`Week ${isoWeek(r[3]!)}`}>{isoWeek(r[3]!)}</span> : null}
          {r.map((k) => {
            const off = offLimits(k, min, max);
            const m = marks?.[k];
            const h = heat(k);
            const sel = k === value || inRange(k, range);
            const edge = !!range && (k === range.from || k === range.to);
            return (
              <button
                type="button" role="gridcell" key={k} ref={(el) => { refs.current[k] = el; }} className="calendar-day" disabled={off}
                data-day={k} data-today={k === todayKey || undefined} data-edge={edge || undefined} data-heat={h > 0 || undefined}
                data-out={(viewMonth && k.slice(0, 7) !== viewMonth.slice(0, 7)) || undefined} data-off={off || undefined}
                style={h > 0 ? ({ '--calendar-heat': calendarHeatShade(h) } as CSSProperties) : undefined}
                tabIndex={k === stop ? 0 : -1} aria-selected={sel} aria-current={k === todayKey ? 'date' : undefined}
                aria-label={calendarDayLabel(k, m, locale)} title={m?.label}
                onClick={() => { p.setCursor(k); pick(k); }} onKeyDown={(e) => onKey(e, k)}
                onMouseEnter={() => p.onDayHover?.(k)} onMouseLeave={() => p.onDayHover?.(null)} onFocus={() => p.setCursor(k)}
              >
                <span className="calendar-num">{parseKey(k).d}</span>
                {p.renderDay ? <span className="calendar-body">{p.renderDay(k)}</span> : m ? <span className="calendar-body"><MarkView m={m} /></span> : null}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* Calendar ---------------------------------------------------------------- */

/** A month grid with a day or a range picked, marks and heat, a month and year jump, and full keyboard support (arrows,
 *  Page Up/Down for months, Shift for years, Home/End, Enter or Space to pick). */
export function Calendar(props: CalendarProps) {
  const { value, size = 'md', min, max, locale } = props;
  const weekStart = useWeekStart(props.weekStart, locale);
  const todayKey = props.today ?? localKey();
  const [innerMonth, setInnerMonth] = useState(monthOf(isKey(value) ? value : todayKey));
  const month = monthOf(props.month ?? innerMonth);
  const [cursor, setCursor] = useState(isKey(value) ? value : clampKey(todayKey, min, max));
  const [jump, setJump] = useState(false);
  const setMonth = (k: string) => { const m = monthOf(k); setInnerMonth(m); props.onMonthChange?.(m); };
  // follow a value changed from outside, turning the page to it
  useEffect(() => { if (isKey(value)) { setCursor(value); if (value.slice(0, 7) !== month.slice(0, 7)) setInnerMonth(monthOf(value)); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const moveCursor = (k: string) => { setCursor(k); if (k.slice(0, 7) !== month.slice(0, 7)) setMonth(k); };
  const days = useMemo(() => monthGrid(month, weekStart), [month, weekStart]);
  const title = fmt(month, { month: 'long', year: 'numeric' }, locale);
  const step = (n: -1 | 1) => { setMonth(addMonths(month, n)); setCursor((c) => clampKey(addMonths(c, n), min, max)); };
  const [yr, setYr] = useState(parseKey(month).y);
  useEffect(() => { setYr(parseKey(month).y); }, [month, jump]);
  const todayOff = offLimits(todayKey, min, max);
  return (
    <div className={cx('calendar', props.className)} data-size={size} data-fill={props.fill || undefined}>
      <div className="calendar-bar">
        <IconButton size="sm" className="calendar-nav" aria-label="Previous month" disabled={!calendarCanStep(month, -1, min, max)} onClick={() => step(-1)}><Chevron dir="left" /></IconButton>
        <button type="button" className="calendar-title" aria-live="polite" aria-expanded={jump} aria-label={`${title}, choose month and year`} onClick={() => setJump((j) => !j)}>
          {title}<Chevron dir="down" />
        </button>
        <IconButton size="sm" className="calendar-nav" aria-label="Next month" disabled={!calendarCanStep(month, 1, min, max)} onClick={() => step(1)}><Chevron dir="right" /></IconButton>
        <PillButton size="sm" className="calendar-today" disabled={todayOff} onClick={() => { setJump(false); setMonth(todayKey); setCursor(todayKey); props.onFocusDay?.(todayKey); }}>Today</PillButton>
      </div>
      {jump ? (
        <div className="calendar-jump">
          <div className="calendar-year">
            <IconButton size="sm" className="calendar-nav" aria-label="Previous year" onClick={() => setYr(yr - 1)}><Chevron dir="left" /></IconButton>
            <strong>{yr}</strong>
            <IconButton size="sm" className="calendar-nav" aria-label="Next year" onClick={() => setYr(yr + 1)}><Chevron dir="right" /></IconButton>
          </div>
          <div className="calendar-months">
            {monthNames(locale).map((n, m) => {
              const first = toKey(yr, m, 1);
              const here = first.slice(0, 7) === month.slice(0, 7);
              return (
                <button
                  type="button" key={n} className="calendar-month" aria-label={`${n} ${yr}`} aria-pressed={here}
                  data-today={first.slice(0, 7) === todayKey.slice(0, 7) || undefined} disabled={calendarMonthOff(yr, m, min, max)}
                  onClick={() => { setMonth(first); setCursor((c) => clampKey(toKey(yr, m, Math.min(parseKey(c).d, 28)), min, max)); setJump(false); }}
                >
                  {fmt(first, { month: 'short' }, locale)}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <DayGrid {...props} days={days} cursor={cursor} setCursor={moveCursor} viewMonth={month} todayKey={todayKey} ws={weekStart} />
      )}
    </div>
  );
}

/* WeekStrip --------------------------------------------------------------- */

export type WeekStripProps = Omit<CalendarProps, 'month' | 'onMonthChange' | 'showWeekNumbers'> & {
  /** The week shown (any day inside it). Left to the strip when omitted. */
  week?: string;
  onWeekChange?: (firstDay: string) => void;
};

/** Seven days in one row (the week holding `value` or `week`), with previous and next week buttons. */
export function WeekStrip(props: WeekStripProps) {
  const weekStart = useWeekStart(props.weekStart, props.locale);
  const todayKey = props.today ?? localKey();
  const [inner, setInner] = useState(props.week ?? props.value ?? todayKey);
  const anchor = props.week ?? inner;
  const days = useMemo(() => weekDays(anchor, weekStart), [anchor, weekStart]);
  const [cursor, setCursor] = useState(props.value && isKey(props.value) ? props.value : days.includes(todayKey) ? todayKey : days[0]!);
  const setWeek = (k: string) => { setInner(k); props.onWeekChange?.(startOfWeek(k, weekStart)); };
  useEffect(() => { if (props.value && isKey(props.value) && !days.includes(props.value)) setInner(props.value); }, [props.value]); // eslint-disable-line react-hooks/exhaustive-deps
  const { min, max } = props;
  const by = (n: number) => { setWeek(addDays(days[0]!, n)); setCursor(clampKey(addDays(cursor, n), min, max)); };
  const canPrev = !min || addDays(days[0]!, -1) >= min, canNext = !max || addDays(days[6]!, 1) <= max;
  return (
    <div className={cx('calendar', 'calendar-strip', props.className)} data-size={props.size ?? 'md'} data-fill={props.fill || undefined}>
      <div className="calendar-bar">
        <IconButton size="sm" className="calendar-nav" aria-label="Previous week" disabled={!canPrev} onClick={() => by(-7)}><Chevron dir="left" /></IconButton>
        <span className="calendar-title" data-static="" aria-live="polite">{weekStripLabel(days, props.locale)}</span>
        <IconButton size="sm" className="calendar-nav" aria-label="Next week" disabled={!canNext} onClick={() => by(7)}><Chevron dir="right" /></IconButton>
        <PillButton size="sm" className="calendar-today" disabled={offLimits(todayKey, min, max)} onClick={() => { setWeek(todayKey); setCursor(todayKey); props.onFocusDay?.(todayKey); }}>Today</PillButton>
      </div>
      <DayGrid
        {...props} days={days} cursor={cursor} todayKey={todayKey} ws={weekStart} aria-label={props['aria-label'] ?? 'Week'}
        setCursor={(k) => { setCursor(k); if (!days.includes(k)) setWeek(k); }}
      />
    </div>
  );
}

/* DatePicker -------------------------------------------------------------- */

export interface DatePickerProps {
  /** The day, YYYY-MM-DD ('' for none). */
  value: string;
  onChange: (day: string) => void;
  min?: string;
  max?: string;
  weekStart?: WeekStart;
  locale?: string;
  marks?: Record<string, DayMark>;
  heat?: boolean;
  today?: string;
  placeholder?: string;
  /** A clear button while there is a day. */
  clearable?: boolean;
  size?: 'sm' | 'md';
  width?: number | string;
  disabled?: boolean;
  className?: string;
  title?: string;
  'aria-label'?: string;
  /** Start open (a gallery, a test). */
  defaultOpen?: boolean;
}

const CalendarGlyph = () => (
  <svg className="datepicker-glyph" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

/** A select-like date field: shows the day in words and opens a Calendar in a glass popover (portalled to <body>).
 *  Typing a YYYY-MM-DD day and Return also works. Escape closes it and focus comes back to the field. */
export function DatePicker({
  value, onChange, min, max, weekStart, locale, marks, heat, today, placeholder = 'Pick a date', clearable, size = 'md', width, disabled,
  className, title, defaultOpen = false, ...rest
}: DatePickerProps) {
  const [open, setOpen] = useState(defaultOpen && !disabled);
  const [text, setText] = useState('');
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const refocusing = useRef(false); // focus coming back from the popover must not open it again
  const uid = useId();
  const shown = isKey(value) ? fmt(value, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }, locale) : '';
  const refocus = () => { if (input.current) { refocusing.current = true; input.current.focus(); refocusing.current = false; } };
  const close = (back = false) => { setOpen(false); setText(''); if (back) refocus(); };
  const openIt = () => { if (!disabled && !refocusing.current) setOpen(true); };

  useLayoutEffect(() => {
    if (!open || !box.current) { setPos(null); return; }
    const place = () => {
      const a = box.current!.getBoundingClientRect();
      const w = pop.current?.offsetWidth || 300, h = pop.current?.offsetHeight || 360;
      setPos(placePanel(a, w, h, innerWidth, innerHeight, 6, 8));
    };
    place();
    const raf = requestAnimationFrame(place); // again once the popover has its real size
    addEventListener('resize', place); addEventListener('scroll', place, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', place); removeEventListener('scroll', place, true); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!inside(e, box.current, pop.current)) close(); };
    addEventListener('mousedown', down);
    return () => removeEventListener('mousedown', down);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once placed, focus moves into the grid, onto the chosen day (or today).
  useEffect(() => {
    if (!open || !pos) return;
    const t = setTimeout(() => pop.current?.querySelector<HTMLElement>('.calendar-day[tabindex="0"]')?.focus(), 30);
    return () => clearTimeout(t);
  }, [open, pos !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (k: string) => { onChange(clampKey(k, min, max)); close(true); };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const act = datePickerKey(e.key, open, !!text);
    if (act === 'open') { e.preventDefault(); if (!disabled) setOpen(true); }
    else if (act === 'commit') { e.preventDefault(); const k = datePickerParse(text, min, max); if (k) commit(k); else setText(''); }
    else if (act === 'close') { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } close(); }
  };
  return (
    <div
      ref={box} className={cx('datepicker', className)} data-size={size} data-open={open || undefined} data-disabled={disabled || undefined}
      style={width !== undefined ? { width } : undefined} title={title}
    >
      <input
        ref={input} role="combobox" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `${uid}-cal` : undefined}
        aria-label={rest['aria-label'] ?? 'Date'} disabled={disabled} autoComplete="off" spellCheck={false}
        value={open ? text : shown} placeholder={open ? shown || 'YYYY-MM-DD' : placeholder}
        onChange={(e) => setText(e.target.value)} onClick={openIt} onFocus={openIt} onKeyDown={onKey}
      />
      {clearable && value && !open && !disabled ? (
        <button
          type="button" className="datepicker-clear" aria-label="Clear date"
          onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(''); refocus(); }}
        ><CloseIcon size={12} /></button>
      ) : null}
      <CalendarGlyph />
      {open && (pos || typeof document === 'undefined') ? createPopover() : null}
    </div>
  );

  function createPopover() {
    const node = (
      <div
        ref={pop} id={`${uid}-cal`} role="dialog" aria-label="Choose a date" className="datepicker-pop"
        style={pos ? { left: pos.left, top: pos.top } : undefined}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } }}
        onBlur={(e) => { const to = e.relatedTarget as Node | null; if (to && !pop.current?.contains(to) && !box.current?.contains(to)) close(); }}
      >
        <Calendar value={isKey(value) ? value : undefined} onChange={commit} min={min} max={max} weekStart={weekStart} locale={locale} marks={marks} heat={heat} today={today} size="sm" />
      </div>
    );
    return typeof document === 'undefined' ? node : createPortal(node, portalTarget(box.current));
  }
}
