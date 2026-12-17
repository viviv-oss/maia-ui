// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). 
// maia-ui MacroRange (17 Dec 2026, for ozo's deked, the Viviv FX Rack; design pass ozo-rack-page, variant A Rail). New
// in maia-ui. A macro's mapping onto one control: the range it moves the control through (From → To, To below From
// inverts it), drawn in the macro's colour under the control, with a dot where the control sits now. Drag an end (the
// nearer one moves), or focus an end and use the arrows. The shaping maths (macroCurve, macroMap) is here too, so a page
// and its plugin agree on what a macro does to a control.
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef } from 'react';
import { captureDrag } from '../../lib/dragLock';

export type MacroCurve = 'linear' | 'easeIn' | 'easeOut' | 's';
export const MACRO_CURVES: readonly { value: MacroCurve; label: string }[] = [
  { value: 'linear', label: 'Linear' }, { value: 'easeIn', label: 'Ease In' }, { value: 'easeOut', label: 'Ease Out' }, { value: 's', label: 'S' },
];

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);

/** A macro position (0..1) shaped by the curve, 0..1. Ease In starts slow, Ease Out starts fast, S does both. */
export function macroCurve(curve: MacroCurve, x: number): number {
  const t = clamp01(x);
  switch (curve) {
    case 'easeIn': return t * t;
    case 'easeOut': return 1 - (1 - t) * (1 - t);
    case 's': return t * t * (3 - 2 * t);
    default: return t;
  }
}

/** Where a macro at `macro` (0..1) puts the control, 0..1 of the control's range: From at 0, To at 1, along the curve. */
export function macroMap(from: number, to: number, curve: MacroCurve, macro: number): number {
  const a = clamp01(from), b = clamp01(to);
  return a + (b - a) * macroCurve(curve, macro);
}

/** The drawn span: the low and high ends, and whether it runs downwards (To below From). */
export function macroSpan(from: number, to: number): { lo: number; hi: number; inverted: boolean } {
  const a = clamp01(from), b = clamp01(to);
  return { lo: Math.min(a, b), hi: Math.max(a, b), inverted: b < a };
}

/** Which end a press at x (0..1) takes: the nearer, To on a tie (so a fresh 0..0 range opens upwards). */
export function macroNearestEnd(x: number, from: number, to: number): 'from' | 'to' {
  return Math.abs(clamp01(x) - clamp01(from)) < Math.abs(clamp01(x) - clamp01(to)) ? 'from' : 'to';
}

export interface MacroRangeProps {
  /** Spoken name, e.g. "Drive to Low Drive". */
  label: string;
  /** 0..1 of the control's range. */
  from: number;
  to: number;
  /** Where the control is now (0..1), drawn as a dot; omit to hide it. */
  value?: number;
  /** The macro's colour (any CSS colour). Default the accent. */
  color?: string;
  /** A change of either end. Without it the range is read-only. */
  onChange?: (range: { from: number; to: number }) => void;
  /** A drag or key run ended (for one undo step). */
  onCommit?: () => void;
  /** Width in px (default 56); 'fill' stretches to its box. */
  width?: number | 'fill';
  /** Shown as text to assistive tech for each end, e.g. (x) => "40 %". */
  format?: (x: number) => string;
  className?: string;
  style?: CSSProperties;
}

/** The range a macro moves one control through, drawn under that control. */
export function MacroRange({ label, from, to, value, color, onChange, onCommit, width = 56, format, className, style }: MacroRangeProps) {
  const box = useRef<HTMLDivElement>(null);
  const end = useRef<'from' | 'to'>('to');
  const { lo, hi, inverted } = macroSpan(from, to);
  const at = (e: PointerEvent) => {
    const b = box.current?.getBoundingClientRect();
    return b && b.width > 0 ? clamp01((e.clientX - b.left) / b.width) : 0;
  };
  const set = (which: 'from' | 'to', x: number) => onChange?.(which === 'from' ? { from: clamp01(x), to } : { from, to: clamp01(x) });
  const key = (which: 'from' | 'to') => (e: KeyboardEvent) => {
    const v = which === 'from' ? from : to;
    const step = e.shiftKey ? 0.1 : 0.01;
    const next = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? v + step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? v - step
      : e.key === 'Home' ? 0 : e.key === 'End' ? 1 : null;
    if (next === null || !onChange) return;
    e.preventDefault();
    set(which, next);
  };
  const say = (x: number) => (format ? format(x) : `${Math.round(clamp01(x) * 100)} %`);
  const handle = (which: 'from' | 'to') => (
    <span role="slider" tabIndex={onChange ? 0 : -1} className={`macro-range-end macro-range-${which}`} data-down={which === 'to' && inverted ? '' : undefined}
      aria-label={`${label}: ${which === 'from' ? 'From' : 'To'}`} aria-valuemin={0} aria-valuemax={1}
      aria-valuenow={Number(clamp01(which === 'from' ? from : to).toFixed(3))} aria-valuetext={say(which === 'from' ? from : to)}
      aria-readonly={onChange ? undefined : true} style={{ left: `${clamp01(which === 'from' ? from : to) * 100}%` }}
      onKeyDown={key(which)} onKeyUp={() => onCommit?.()} />
  );
  return (
    <div ref={box} className={`macro-range${className ? ` ${className}` : ''}`} data-fill={width === 'fill' ? '' : undefined}
      data-readonly={onChange ? undefined : ''} data-inverted={inverted ? '' : undefined}
      style={{ ...(width === 'fill' ? {} : { width }), ...(color ? { ['--macro-hue' as string]: color } : {}), ...style }}
      onPointerDown={(e) => {
        if (!onChange || e.button !== 0) return;
        const x = at(e);
        end.current = macroNearestEnd(x, from, to);
        captureDrag(e);
        set(end.current, x);
      }}
      onPointerMove={(e) => { if (onChange && e.buttons & 1) set(end.current, at(e)); }}
      onPointerUp={() => onCommit?.()}>
      <span className="macro-range-track" />
      <span className="macro-range-span" style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }} />
      {handle('from')}
      {handle('to')}
      {value !== undefined ? <span className="macro-range-now" aria-hidden style={{ left: `${clamp01(value) * 100}%` }} /> : null}
    </div>
  );
}
