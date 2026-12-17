// maia-ui InlineNumber: a number you scrub by dragging, step with the keys or type in, shown as plain text in a row
// (a band's "1.2 kHz  +3.5 dB  Q 0.71"). New in maia-ui (15 Dec 2026), built here, not in Merope; style source merope
// src/styles/prefs.css @ snapshot/flow-engine (df1621e).
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { clamp, trimNum } from '../../lib/drag';
import { captureDrag } from '../../lib/dragLock';
import { isMenuPress, paramMenuHandlers, type ParamMenuExtra } from '../../audio/param-menu/ParamMenu';

export type InlineNumberScale = 'linear' | 'log';

export interface InlineNumberProps {
  /** Its name ("Frequency"). Shown before the value only with `showLabel`; also what a screen reader says, unless `accessibleName` is set. */
  label: string;
  /** The name a screen reader says, when it needs more than the label shown ("Band 2 Q" for a label of "Q"). */
  accessibleName?: string;
  value: number;
  min: number;
  max: number;
  /** The value snaps to this. Default 0.01. */
  step?: number;
  onChange: (v: number) => void;
  /** 'log' for frequency, time and Q, so each octave takes the same drag. Needs min > 0. Default 'linear'. */
  scale?: InlineNumberScale;
  /** Double-click (with the text editor off), Delete or Backspace go back to it. */
  defaultValue?: number;
  /** Appended to the number: "dB", "ms". */
  unit?: string;
  /** Full control over the shown text (wins over unit), e.g. formatHz. */
  format?: (v: number) => string;
  /** Reads typed text. Default: the first number in it, with "k" for thousands ("1.2k", "1.2 kHz"). */
  parse?: (text: string) => number | null;
  /** Pixels of drag for the whole range. Default 240. */
  pixels?: number;
  /** Show the label before the value ("Q 0.71"). */
  showLabel?: boolean;
  disabled?: boolean;
  /** One drag or one typed edit starts and ends (for one undo step). */
  onGesture?: (phase: 'start' | 'end') => void;
  className?: string;
  /** The right-click menu: the page's own sections after the standard ones, or false for none (see ParamMenu). */
  menu?: ParamMenuExtra;
}

/** Where a value sits on its range, 0 to 1, and back. Pure (tested). */
export function inlinePosition(v: number, min: number, max: number, scale: InlineNumberScale = 'linear'): number {
  if (max <= min) return 0;
  if (scale === 'log' && min > 0) return clamp(Math.log(clamp(v, min, max) / min) / Math.log(max / min), 0, 1);
  return clamp((v - min) / (max - min), 0, 1);
}
export function inlineValue(t: number, min: number, max: number, scale: InlineNumberScale = 'linear'): number {
  const u = clamp(t, 0, 1);
  return scale === 'log' && min > 0 ? min * (max / min) ** u : min + u * (max - min);
}
/** Snaps to the step (from min), held inside the range. */
export const inlineSnap = (v: number, min: number, max: number, step = 0.01) =>
  clamp(Number((Math.round((v - min) / step) * step + min).toFixed(6)), min, max);

/** The default reader: "1.2k", "1.2 kHz", "-3,5 dB" (a comma decimal too), "+6". Null when there is no number. */
export function parseInlineNumber(text: string): number | null {
  const m = text.trim().replace(',', '.').match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(k)?/i);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] ? 1000 : 1);
  return Number.isFinite(n) ? n : null;
}

/** The value a key moves to, or null. Linear: arrows step, Shift+arrows and PageUp/PageDown a tenth of the range.
 *  Log: arrows a hundredth of the range's position, Shift a tenth. Home and End go to the ends. Pure (tested). */
export function inlineKey(key: string, shift: boolean, v: number, min: number, max: number, step: number, scale: InlineNumberScale): number | null {
  if (key === 'Home') return min;
  if (key === 'End') return max;
  const dir = key === 'ArrowUp' || key === 'ArrowRight' || key === 'PageUp' ? 1 : key === 'ArrowDown' || key === 'ArrowLeft' || key === 'PageDown' ? -1 : 0;
  if (!dir) return null;
  const big = shift || key === 'PageUp' || key === 'PageDown';
  if (scale === 'log' && min > 0) return inlineSnap(inlineValue(inlinePosition(v, min, max, 'log') + dir * (big ? 0.1 : 0.01), min, max, 'log'), min, max, step);
  return inlineSnap(clamp(v + dir * (big ? Math.max(step, (max - min) / 10) : step), min, max), min, max, step);
}

/** A number in a line of text. Drag left, right, up or down to scrub it (Shift: ten times finer), use the arrow keys,
 *  or double-click (or press Return) to type one; Return keeps it, Escape drops it. */
export function InlineNumber({
  label, accessibleName, value, min, max, step = 0.01, onChange, scale = 'linear', defaultValue, unit, format, parse = parseInlineNumber,
  pixels = 240, showLabel = false, disabled, onGesture, className, menu: extra,
}: InlineNumberProps) {
  const v = clamp(value, min, max);
  const shown = format ? format(v) : `${trimNum(v, step)}${unit ? ` ${unit}` : ''}`;
  const [draft, setDraft] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (draft !== null) field.current?.select(); }, [draft !== null]);

  const set = (n: number) => { const s = inlineSnap(n, min, max, step); if (s !== v) onChange(s); };
  const edit = () => { if (!disabled) setDraft(trimNum(v, step)); };
  const commit = (keep: boolean) => {
    if (draft === null) return;
    const n = keep ? parse(draft) : null;
    setDraft(null);
    if (n !== null) { onGesture?.('start'); set(n); onGesture?.('end'); }
    host.current?.focus();
  };

  const menu = paramMenuHandlers({ label: accessibleName ?? label, value: v, min, max, step, display: shown, defaultValue, disabled, onChange, onGesture, parse, menu: extra });
  const onPointerDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (disabled || e.button !== 0 || isMenuPress(e)) return;
    captureDrag(e);
    drag.current = { x: e.clientX, y: e.clientY, t: inlinePosition(v, min, max, scale), moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) <= 3) return;
      d.moved = true; e.currentTarget.dataset.dragging = 'true'; onGesture?.('start');
    }
    d.t = clamp(d.t + ((dx - dy) / pixels) * (e.shiftKey ? 0.1 : 1), 0, 1);
    d.x = e.clientX; d.y = e.clientY;
    set(inlineValue(d.t, min, max, scale));
  };
  const end = (e: PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    if (d?.moved) onGesture?.('end');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (menu.menuKey(e) || disabled) return;
    if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); edit(); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && defaultValue !== undefined) { e.preventDefault(); set(defaultValue); return; }
    const n = inlineKey(e.key, e.shiftKey, v, min, max, step, scale);
    if (n === null) return;
    e.preventDefault();
    set(n);
  };

  const cls = ['inline-number', className].filter(Boolean).join(' ');
  if (draft !== null) {
    return (
      <span className={cls} data-editing="true">
        {showLabel ? <span className="inline-number-label" aria-hidden="true">{label}</span> : null}
        <span className="focus-ring-box inline-number-box"><input ref={field} className="inline-number-field" aria-label={accessibleName ?? label} value={draft} inputMode="decimal" spellCheck={false}
          size={Math.max(3, draft.length + 1)} onChange={(e) => setDraft(e.target.value)} onBlur={() => commit(true)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commit(false); } }} /></span>
      </span>
    );
  }
  return (
    <span ref={host} className={cls} role="spinbutton" tabIndex={disabled ? -1 : 0} aria-label={accessibleName ?? label}
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={shown} aria-disabled={disabled || undefined}
      aria-description={`Drag or use the arrow keys to change it. Return to type a value${defaultValue !== undefined ? '. Delete resets it' : ''}.`}
      data-disabled={disabled || undefined}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={end} onPointerCancel={end}
      onDoubleClick={() => edit()} onKeyDown={onKeyDown} onContextMenu={menu.onContextMenu}>
      {showLabel ? <span className="inline-number-label" aria-hidden="true">{label}</span> : null}
      <span className="inline-number-value" aria-hidden="true">{shown}</span>
    </span>
  );
}
