// TimeField is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// TimeField is new in maia-ui (15 Dec 2026).
// A time of day as two small typed parts, HH : MM, on a 12 or 24 hour face (12 adds an AM/PM switch). The value is always
// 24-hour "HH:MM" (what <input type="time"> uses), whatever the face shows, and onChange never gets a half-typed or
// out-of-range time. Typing two digits (or one that can't start a valid pair, like "7" for hours) commits the part and
// moves on; Up and Down step and wrap; ":" or Right at the end moves on; Backspace on an empty minute or Left at its start
// goes back. Hairline frame, a holo spectrum edge while it has focus; the pure helpers below hold every decision.
import { useRef, useState, type KeyboardEvent, type RefObject } from 'react';

/** Which face to draw: 'system' follows the locale's hour cycle, '12' and '24' force one. */
export type TimeClock = 'system' | '12' | '24';
/** A time of day, 24-hour. */
export interface TimeHM { h: number; m: number }

/* Pure helpers ------------------------------------------------------------ */

/** "7:05" or "07:05" to { h: 7, m: 5 }; anything else (24:00, 12:60, "7:5", not a string) is null. */
export function parseTime(v: unknown): TimeHM | null {
  const x = typeof v === 'string' ? /^(\d{1,2}):(\d{2})$/.exec(v.trim()) : null;
  if (!x) return null;
  const h = Number(x[1]), m = Number(x[2]);
  return h < 24 && m < 60 ? { h, m } : null;
}
/** { h: 0, m: 5 } to "00:05". */
export const formatTime = ({ h, m }: TimeHM): string => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

/** The face to draw. 'system' (or anything unrecognised) follows the locale: h11 and h12 cycles give '12'. */
export function timeFace(hours: TimeClock | undefined, locale?: string): '12' | '24' {
  if (hours === '12' || hours === '24') return hours;
  try {
    const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
    return cycle === 'h11' || cycle === 'h12' ? '12' : '24';
  } catch { return '24'; }
}

/** 0 is 12 AM, 12 is 12 PM, 13 is 1 PM. */
export const to12Hour = (h24: number): { h: number; pm: boolean } => ({ h: h24 % 12 || 12, pm: h24 >= 12 });
export const from12Hour = (h12: number, pm: boolean): number => (h12 % 12) + (pm ? 12 : 0);

/** The hour part's range on a face: 1..12 or 0..23. */
export const timeHourRange = (face: '12' | '24'): [number, number] => (face === '12' ? [1, 12] : [0, 23]);

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
/** Wraps into [min, max]: 23 up gives 0, 0 down gives 23, 13 on a 1..12 face gives 1. */
export const wrapTimePart = (n: number, min: number, max: number): number => {
  const span = max - min + 1;
  return ((((n - min) % span) + span) % span) + min;
};

/** Typed text of one part to a number inside [min, max]; empty or non-numeric text keeps `fallback`. */
export function commitTimePart(text: string, min: number, max: number, fallback: number): number {
  const n = parseInt(text.replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}

/** What the text typed into a part means: keep it as a draft, or commit it and move on. Non-digits are dropped, at most
 *  two digits are kept, and one digit commits at once when no second digit could follow it ("7" when the most is 23). */
export function typeTimePart(raw: string, max: number): { draft: string } | { commit: string } {
  const t = raw.replace(/\D/g, '').slice(0, 2);
  return t.length === 2 || (t.length === 1 && Number(t) * 10 > max) ? { commit: t } : { draft: t };
}

/** What a key does in a part. `draft` is the text typed so far (null when nothing is typed); `atStart` and `atEnd` say
 *  where the caret is; `hasPrev` whether there is a part before it. */
export type TimePartAction = 'up' | 'down' | 'commit' | 'next' | 'prev' | null;
export function timePartKey(key: string, o: { draft: string | null; atStart: boolean; atEnd: boolean; hasPrev: boolean }): TimePartAction {
  if (key === 'ArrowUp') return 'up';
  if (key === 'ArrowDown') return 'down';
  if (key === 'Enter') return 'commit';
  if (key === ':' || (key === 'ArrowRight' && o.atEnd)) return 'next';
  if (o.hasPrev && ((key === 'Backspace' && o.draft === '') || (key === 'ArrowLeft' && o.atStart))) return 'prev';
  return null;
}

/** The hour shown on a face, or null for no time yet. */
export function shownHour(value: string, face: '12' | '24'): number | null {
  const cur = parseTime(value);
  return cur ? (face === '12' ? to12Hour(cur.h).h : cur.h) : null;
}

/** Sets the hour as the face shows it (1..12 keeps AM/PM), keeping the minute. From no time, the minute is 00. */
export function setTimeHour(value: string, n: number, face: '12' | '24'): string {
  const base = parseTime(value) ?? { h: 0, m: 0 };
  return formatTime({ h: face === '12' ? from12Hour(n, to12Hour(base.h).pm) : n, m: base.m });
}
/** Sets the minute, keeping the hour. */
export function setTimeMinute(value: string, n: number): string {
  const base = parseTime(value) ?? { h: 0, m: 0 };
  return formatTime({ h: base.h, m: n });
}
/** Up or Down on the hour: wraps on the face and keeps AM/PM (12 PM up is 1 PM, down is 11 PM; 23 up is 00).
 *  From no time, Up starts at the low end and Down at the high end. */
export function stepTimeHour(value: string, dir: 1 | -1, face: '12' | '24'): string {
  const [lo, hi] = timeHourRange(face);
  const shown = shownHour(value, face);
  const n = shown != null ? wrapTimePart(shown + dir, lo, hi) : dir === 1 ? lo : hi;
  return setTimeHour(value, n, face);
}
/** Up or Down on the minute: wraps 59 to 00. From no time, Up gives 00 and Down 59. */
export function stepTimeMinute(value: string, dir: 1 | -1): string {
  const cur = parseTime(value);
  return setTimeMinute(value, cur ? wrapTimePart(cur.m + dir, 0, 59) : dir === 1 ? 0 : 59);
}
/** Switches AM and PM, keeping the clock time. */
export function toggleTimeHalf(value: string): string {
  const base = parseTime(value) ?? { h: 0, m: 0 };
  return formatTime({ h: (base.h + 12) % 24, m: base.m });
}

/* One part ---------------------------------------------------------------- */

interface PartProps {
  text: string; label: string; min: number; max: number; current: number | null; disabled?: boolean; id?: string;
  /** What a screen reader says for the value, when the number alone isn't enough ("7 PM"). */
  valueText?: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onCommit: (n: number) => void; onStep: (dir: 1 | -1) => void; onNext: () => void; onPrev?: () => void;
}

function TimePart({ text, label, min, max, current, disabled, id, valueText, inputRef, onCommit, onStep, onNext, onPrev }: PartProps) {
  const [draft, setDraftState] = useState<string | null>(null);
  // Mirrored in a ref: a second digit commits and moves focus on, and the blur that follows runs before React renders
  // again, so it has to see the cleared draft (reading state there would commit the first digit a second time).
  const draftRef = useRef<string | null>(null);
  const setDraft = (d: string | null) => { draftRef.current = d; setDraftState(d); };
  const commit = (t: string) => onCommit(commitTimePart(t, min, max, current ?? min));
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget, d = draftRef.current;
    const act = timePartKey(e.key, { draft: d, atStart: el.selectionStart === 0, atEnd: el.selectionStart === el.value.length, hasPrev: !!onPrev });
    if (act === 'up' || act === 'down') { e.preventDefault(); setDraft(null); onStep(act === 'up' ? 1 : -1); }
    else if (act === 'commit') { if (d != null && d !== '') commit(d); setDraft(null); }
    else if (act === 'next') { e.preventDefault(); if (d != null && d !== '') commit(d); setDraft(null); onNext(); }
    else if (act === 'prev') { e.preventDefault(); onPrev?.(); }
  };
  return (
    <span className="focus-ring-box time-field-slot"><input
      ref={inputRef} id={id} className="time-field-part" type="text" inputMode="numeric" autoComplete="off" spellCheck={false}
      role="spinbutton" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={current ?? undefined}
      aria-valuetext={current == null ? undefined : valueText}
      disabled={disabled} value={draft ?? text} placeholder="--"
      onFocus={(e) => { setDraft(null); e.currentTarget.select(); }}
      onChange={(e) => {
        // Nothing typed yet this time: the keystroke replaces the shown value, wherever the caret is (a click to focus
        // can drop the select-all). A paste (no `data`) reads the whole text; typeTimePart keeps the first two digits.
        const typed = (e.nativeEvent as InputEvent).data;
        const r = typeTimePart(draftRef.current == null && typed ? typed : e.currentTarget.value, max);
        if ('commit' in r) { setDraft(null); commit(r.commit); onNext(); } else setDraft(r.draft);
      }}
      onBlur={() => { const d = draftRef.current; if (d != null && d !== '') commit(d); setDraft(null); }}
      onKeyDown={onKey}
    /></span>
  );
}

/* The field --------------------------------------------------------------- */

export interface TimeFieldProps {
  /** Names the group for screen readers (and is the visible label with showLabel). */
  label: string;
  /** 24-hour "HH:MM", or "" for no time yet. */
  value: string;
  onChange: (value: string) => void;
  /** The face: 'system' (default) follows the locale, '12' adds AM/PM, '24' shows 00..23. */
  hours?: TimeClock;
  /** Locale for 'system' (default: the browser's). */
  locale?: string;
  disabled?: boolean;
  /** Goes on the hour part, so a <label htmlFor> outside can point at the field. */
  id?: string;
  /** Show the label above the field, with the same rhythm as the other form rows. */
  showLabel?: boolean;
}

/** A segmented time of day: hour, minute and, on a 12-hour face, an AM/PM switch. */
export function TimeField({ label, value, onChange, hours = 'system', locale, disabled = false, id, showLabel = false }: TimeFieldProps) {
  const face = timeFace(hours, locale);
  const cur = parseTime(value);
  const hour = shownHour(value, face);
  const [lo, hi] = timeHourRange(face);
  const pm = to12Hour(cur?.h ?? 0).pm;
  const hRef = useRef<HTMLInputElement>(null), mRef = useRef<HTMLInputElement>(null), halfRef = useRef<HTMLButtonElement>(null);
  const emit = (next: string) => { if (next !== value) onChange(next); };
  const toggle = () => emit(toggleTimeHalf(value));
  const field = (
    <span className="time-field" role="group" aria-label={label} data-face={face} data-disabled={disabled || undefined} data-empty={cur ? undefined : ''}>
      <TimePart id={id} inputRef={hRef} label="Hour" min={lo} max={hi} disabled={disabled} current={hour}
        valueText={face === '12' && hour != null ? `${hour} ${pm ? 'PM' : 'AM'}` : undefined}
        text={hour == null ? '' : String(hour).padStart(2, '0')}
        onCommit={(n) => emit(setTimeHour(value, n, face))} onStep={(d) => emit(stepTimeHour(value, d, face))}
        onNext={() => mRef.current?.focus()} />
      <span className="time-field-sep" aria-hidden="true">:</span>
      <TimePart inputRef={mRef} label="Minute" min={0} max={59} disabled={disabled} current={cur ? cur.m : null}
        text={cur ? String(cur.m).padStart(2, '0') : ''}
        onCommit={(n) => emit(setTimeMinute(value, n))} onStep={(d) => emit(stepTimeMinute(value, d))}
        onNext={() => halfRef.current?.focus()} onPrev={() => hRef.current?.focus()} />
      {face === '12' && (
        <button ref={halfRef} type="button" className="time-field-half" disabled={disabled} aria-label={`${pm ? 'PM' : 'AM'}, press to switch`} onClick={toggle}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); toggle(); }
            else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); mRef.current?.focus(); }
          }}>
          {pm ? 'PM' : 'AM'}
        </button>
      )}
    </span>
  );
  if (!showLabel) return field;
  return (
    <div className="time-field-row">
      <span className="time-field-label" aria-hidden="true">{label}</span>
      {field}
    </div>
  );
}
