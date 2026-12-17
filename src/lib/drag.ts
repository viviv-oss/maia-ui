// Drag, wheel, double-click and keys that move a number between min and max: shared by the Dial, Knob and Fader.
// Split out of maia-ui's Studio.tsx (15 Dec 2026, docs/PARADIGM.md); built here, not in Merope.
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { keyStep } from '../components/Controls';
import { captureDrag } from './dragLock';
import { contextMenuHosted, type ParamMenuExtra } from '../audio/param-menu/ParamMenu';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A value as short text: no more decimals than its step needs. */
export const trimNum = (v: number, step = 0.01) => {
  const places = Math.min(4, Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)));
  return Number(v.toFixed(places)).toString();
};

export type DragAxis = 'both' | 'vertical' | 'horizontal';

export interface DragValue {
  label: string; value: number; min: number; max: number; step?: number; display: string; onChange: (v: number) => void;
  defaultValue?: number; disabled?: boolean;
  /** Which drags move it: both (up or right raise, down or left lower; diagonals add), or one axis. Default both. */
  axis?: DragAxis;
  /** Knob: an effect layer while it turns (needs an EffectsProvider). Default true. */
  effects?: boolean;
  /** The right-click menu (with a ContextMenuHost mounted): the page's own sections after the standard ones, or false
   *  for none. See ParamMenu. */
  menu?: ParamMenuExtra;
}

/** Drag moves a value (Shift: ten times finer), the wheel and trackpad too (both axes), double-click resets to
 *  defaultValue. Keys match Slider: arrows step, Shift+arrows and PageUp/PageDown move a tenth, Home/End go to the
 *  ends. Shared by Knob and Fader. `pixels` is the drag for the full range. */
export function useDrag(props: DragValue, pixels: number) {
  const { value, min, max, step = 0.01, onChange, defaultValue, disabled, axis = 'both' } = props;
  const start = useRef<{ x: number; y: number; v: number } | null>(null);
  const el = useRef<HTMLElement | null>(null);
  const live = useRef(props);
  live.current = props;
  const snap = (v: number) => clamp(Number((Math.round((v - min) / step) * step + min).toFixed(6)), min, max);
  const along = (dx: number, dy: number, ax: DragAxis) => (ax === 'vertical' ? -dy : ax === 'horizontal' ? dx : dx - dy);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let acc: number | null = null;
    let last = 0;
    // Native and non-passive, so the page doesn't scroll while the wheel turns the knob.
    const onWheel = (e: WheelEvent) => {
      const p = live.current;
      if (p.disabled) return;
      e.preventDefault();
      const now = performance.now();
      if (acc === null || now - last > 400) acc = p.value;
      last = now;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      // Scrolling up or right raises, down or left lowers. Shift may swap the wheel's axes, so both count.
      const d = along(e.deltaX * unit, e.deltaY * unit, p.axis ?? 'both');
      const lo = p.min, hi = p.max, st = p.step ?? 0.01;
      acc = clamp(acc + (d / pixels) * (hi - lo) * (e.shiftKey ? 0.1 : 1), lo, hi);
      const n = clamp(Number((Math.round((acc - lo) / st) * st + lo).toFixed(6)), lo, hi);
      if (n !== p.value) p.onChange(n);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [pixels]);
  return {
    ref: (node: HTMLElement | null) => { el.current = node; },
    'data-axis': axis,
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (disabled || e.button !== 0 || (e.ctrlKey && contextMenuHosted())) return;
      const node = e.currentTarget;
      node.dataset.dragging = 'true';
      // The shared drag lock: capture, and no text selection anywhere until it lets go, however the drag ends.
      captureDrag(e, { onRelease: () => { start.current = null; delete node.dataset.dragging; } });
      start.current = { x: e.clientX, y: e.clientY, v: value };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s) return;
      const d = along(e.clientX - s.x, e.clientY - s.y, axis);
      s.v = clamp(s.v + (d / pixels) * (max - min) * (e.shiftKey ? 0.1 : 1), min, max);
      s.x = e.clientX;
      s.y = e.clientY;
      const n = snap(s.v);
      if (n !== value) onChange(n);
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => { start.current = null; delete e.currentTarget.dataset.dragging; },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => { start.current = null; delete e.currentTarget.dataset.dragging; },
    onDoubleClick: () => { if (defaultValue !== undefined && !disabled) onChange(defaultValue); },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      const next = keyStep(e.key, e.shiftKey, value, min, max, step);
      if (next === null) return;
      e.preventDefault();
      onChange(snap(next));
    },
  };
}
