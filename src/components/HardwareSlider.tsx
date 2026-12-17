// HardwareSlider is new in maia-ui (not in merope), on the Dial and merope's slider tokens @ snapshot/flow-engine (df1621e).
// Made 15 Dec 2026: the universal slider, made the Dial's way. A recessed groove, a glowing
// fill whose colours run along it, and a raised round thumb with a lit tip. It is what <Slider look="hardware"> draws.
// Every part is a token, so a brand restyles it without forking it:
//   --slider-fill-1..3  the fill's colour stops (each falls back to the one before, then --dial-arc-1..3, then the accent),
//                       so a brand that colours its Dial's arc gets the same slider for free
//   --slider-tip, --slider-tip-glow  the thumb's indicator (fall back to --dial-tip and --dial-tip-glow)
//   --slider-ring       a ring round the thumb on hover, focus or drag (falls back to --dial-ring; none by default)
//   --slider-height     the groove's thickness; --slider-thumb  the thumb's size
// It moves the way the Dial does: drag (Shift for ten times finer), the wheel and trackpad, the arrow keys (Shift and
// PageUp/PageDown for big steps, Home/End for the ends), double-click, Delete or Backspace to reset. A press on the
// groove jumps there first, as a slider should.
import { createElement, memo, useEffect, useLayoutEffect, useRef, type ComponentType, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { keyStep } from './Controls';
import { captureDrag } from '../lib/dragLock';
import { isMenuPress, paramMenuHandlers, type ParamMenuExtra } from '../audio/param-menu/ParamMenu';

/** Wraps a control so a parent's re-render skips it unless what it shows changed (15 Dec 2026: seven dials turning at
 *  once in one ControlGrid re-rendered every sibling on every move). Its function props (onChange, onClick, ...) go
 *  on as steady stand-ins that always call the latest one, so a fresh arrow function each render doesn't count as a
 *  change, and a skipped control never calls a stale handler. Knob, Dial, Slider and HardwareSlider are wrapped. */
export function steady<P extends object>(Body: ComponentType<P>, name: string) {
  const Inner = memo(Body);
  Inner.displayName = `${name}Body`;
  function Steady(props: P) {
    const latest = useRef(props);
    latest.current = props;
    const stand = useRef(new Map<string, (...a: unknown[]) => unknown>());
    const passed: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(props)) {
      if (typeof v !== 'function') { passed[k] = v; continue; }
      let f = stand.current.get(k);
      if (!f) {
        f = (...a: unknown[]) => (latest.current as Record<string, ((...b: unknown[]) => unknown) | undefined>)[k]?.(...a);
        stand.current.set(k, f);
      }
      passed[k] = f;
    }
    return createElement(Inner as ComponentType<Record<string, unknown>>, passed);
  }
  Steady.displayName = name;
  Steady.Body = Inner;
  return Steady;
}

/** How long after a value change the next one still counts as the same stream (a drag, the wheel, a held key, or a
 *  linked control following one). */
export const LIVE_MS = 250;

/** Marks `el` with data-live while its value is streaming, so CSS drops the short ease that only programmatic jumps
 *  (a preset, a remix) get. The first change after a rest may ease; every change after it lands in its own frame. */
export function useLiveMark(el: RefObject<HTMLElement | null>, value: number) {
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const node = el.current;
    if (!node) return;
    const now = performance.now();
    if (now - last.current < LIVE_MS) node.dataset.live = 'true';
    last.current = now;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { delete node.dataset.live; }, LIVE_MS);
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);
}

export interface HardwareSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** The shown value; also read to screen readers. Defaults to the number. */
  display?: string;
  onChange: (value: number) => void;
  /** Double-click, Delete or Backspace resets to this. */
  defaultValue?: number;
  orientation?: 'horizontal' | 'vertical';
  /** Hide the label row (the slider is still named). */
  hideLabel?: boolean;
  disabled?: boolean;
  /** Fill from this value instead of from min, e.g. 0 for a pan or a detune that goes both ways. */
  origin?: number;
  className?: string;
  style?: CSSProperties;
  /** The right-click menu: the page's own sections after the standard ones, or false for none (see ParamMenu). */
  menu?: ParamMenuExtra;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Snap a value to the step grid between min and max. */
export function snapToStep(v: number, min: number, max: number, step: number): number {
  return clamp(Number((Math.round((v - min) / step) * step + min).toFixed(6)), min, max);
}

/** The value at a point along the slider: `at` pixels from its start (left, or bottom when vertical) of `size`. */
export function sliderValueAt(at: number, size: number, min: number, max: number, step: number): number {
  const t = clamp(at / (size || 1), 0, 1);
  return snapToStep(min + t * (max - min), min, max, step);
}

function HardwareSliderBody({ label, value, min, max, step = 0.01, display, onChange, defaultValue, orientation = 'horizontal', hideLabel = false, disabled, origin, className, style, menu: extra }: HardwareSliderProps) {
  const vertical = orientation === 'vertical';
  const v = clamp(value, min, max);
  const span = max - min || 1;
  const t = (v - min) / span;
  const o = origin === undefined ? 0 : clamp((origin - min) / span, 0, 1);
  const shown = display ?? String(v);
  const groove = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useLiveMark(root, v);
  const drag = useRef<{ at: number; v: number } | null>(null);
  const live = useRef({ value: v, min, max, step, onChange, disabled, vertical });
  live.current = { value: v, min, max, step, onChange, disabled, vertical };

  // Native and non-passive, so the page doesn't scroll while the wheel moves the slider (as the Dial does).
  useEffect(() => {
    const node = groove.current;
    if (!node) return;
    let acc: number | null = null, last = 0;
    const onWheel = (e: WheelEvent) => {
      const p = live.current;
      if (p.disabled) return;
      e.preventDefault();
      const now = performance.now();
      if (acc === null || now - last > 400) acc = p.value;
      last = now;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const d = e.deltaX * unit - e.deltaY * unit; // up or right raises
      acc = clamp(acc + (d / 200) * (p.max - p.min) * (e.shiftKey ? 0.1 : 1), p.min, p.max);
      const n = snapToStep(acc, p.min, p.max, p.step);
      if (n !== p.value) p.onChange(n);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  const along = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    // the thumb's centre travels inside the groove's ends, half a thumb in from each
    const th = (e.currentTarget.querySelector('.hw-slider-thumb') as HTMLElement | null)?.offsetWidth ?? 0;
    return vertical ? { at: box.bottom - e.clientY - th / 2, size: box.height - th } : { at: e.clientX - box.left - th / 2, size: box.width - th };
  };
  const menu = paramMenuHandlers({ label, value: v, min, max, step, display, defaultValue, disabled, onChange, menu: extra });
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || isMenuPress(e)) return;
    captureDrag(e);
    e.currentTarget.dataset.dragging = 'true';
    const { at, size } = along(e);
    // Shift: take over from where it is, finer; otherwise jump to the press, then follow it.
    const start = e.shiftKey ? v : sliderValueAt(at, size, min, max, step);
    drag.current = { at, v: start };
    if (start !== v) onChange(start);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const { at, size } = along(e);
    d.v = clamp(d.v + ((at - d.at) / (size || 1)) * (max - min) * (e.shiftKey ? 0.1 : 1), min, max);
    d.at = at;
    const n = snapToStep(d.v, min, max, step);
    if (n !== v) onChange(n);
  };
  const end = (e: PointerEvent<HTMLDivElement>) => { drag.current = null; delete e.currentTarget.dataset.dragging; };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (menu.menuKey(e) || disabled) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && defaultValue !== undefined) { e.preventDefault(); onChange(defaultValue); return; }
    const next = keyStep(e.key, e.shiftKey, v, min, max, step);
    if (next === null) return;
    e.preventDefault();
    onChange(snapToStep(next, min, max, step));
  };
  const lo = Math.min(o, t), hi = Math.max(o, t);
  const vars = { '--_hs-t': t, '--_hs-lo': lo, '--_hs-hi': hi, ...style } as CSSProperties;
  const hint = defaultValue !== undefined ? 'Delete resets it.' : undefined;
  return (
    <div ref={root} className={['hw-slider', vertical && 'vertical', hideLabel && 'bare', className].filter(Boolean).join(' ')} data-disabled={disabled || undefined} style={vars}>
      {hideLabel ? null : (
        <span className="slider-head" aria-hidden="true">
          <span className="slider-label">{label}</span>
          <span className="slider-value">{shown}</span>
        </span>
      )}
      <div ref={groove} className="hw-slider-groove" role="slider" tabIndex={disabled ? -1 : 0} aria-label={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={shown} aria-orientation={vertical ? 'vertical' : 'horizontal'}
        aria-disabled={disabled || undefined} aria-description={hint}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={end} onPointerCancel={end} onContextMenu={menu.onContextMenu}
        onDoubleClick={() => { if (defaultValue !== undefined && !disabled) onChange(defaultValue); }} onKeyDown={onKeyDown}>
        <span className="hw-slider-fill" aria-hidden="true" />
        <span className="hw-slider-thumb" aria-hidden="true"><i className="hw-slider-tip" /></span>
      </div>
    </div>
  );
}

/** The universal slider, made the Dial's way. Re-renders only when what it shows changes (see steady). */
export const HardwareSlider = steady(HardwareSliderBody, 'HardwareSlider');
