// ResizeGrip is new in maia-ui (not in merope), on the hairline dividers of merope's prefs panes @ snapshot/flow-engine
// (df1621e), like SplitPane's. Made 14 Dec 2026 for holo-arsenal's dock, whose height is the person's to choose.
// A thin grip on one edge of a panel that changes its size: drag it, or focus it and use the arrows (Shift for bigger
// steps), Home and End for the ends; double-click or Enter puts the size back. The app owns the size (and where it is
// kept); the grip clamps it to [min, max]. A separator to assistive tech, with its value in pixels.
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { captureDrag } from '../lib/dragLock';

export type GripEdge = 'top' | 'bottom' | 'left' | 'right';

export const clampSize = (v: number, min: number, max: number) => Math.round(Math.min(Math.max(min, max), Math.max(min, v)));

/** The size a key moves to (null when the key does nothing). Arrows away from the panel grow it, toward it shrink it. */
export function gripKey(key: string, size: number, edge: GripEdge, min: number, max: number, shift = false, step = 16, reset?: number): number | null {
  const by = shift ? step * 4 : step;
  const grow = { top: 'ArrowUp', bottom: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[edge];
  const shrink = { top: 'ArrowDown', bottom: 'ArrowUp', left: 'ArrowRight', right: 'ArrowLeft' }[edge];
  if (key === grow) return clampSize(size + by, min, max);
  if (key === shrink) return clampSize(size - by, min, max);
  if (key === 'Home') return clampSize(min, min, max);
  if (key === 'End') return clampSize(max, min, max);
  if (key === 'Enter' && reset !== undefined) return clampSize(reset, min, max);
  return null;
}

/** Where the light goes for a pointer at (x, y) and a pill at `r`. Vertical grips follow y; horizontal grips follow x. */
export function gripLight(
  r: { left: number; top: number; width: number; height: number },
  x: number,
  y: number,
  reach: number,
  vertical: boolean,
): { at: number; on: number } {
  const len = vertical ? r.height : r.width;
  if (len <= 0) return { at: 0.5, on: 0 };
  const at = Math.min(1, Math.max(0, vertical ? (y - r.top) / r.height : (x - r.left) / r.width));
  const mid = vertical ? r.left + r.width / 2 : r.top + r.height / 2;
  const off = Math.abs((vertical ? x : y) - mid);
  const along = vertical ? y : x;
  const start = vertical ? r.top : r.left;
  const outside = along < start - reach / 2 || along > start + len + reach / 2;
  const on = outside || off >= reach ? 0 : 1 - off / reach;
  return { at, on: Math.round(on * 1000) / 1000 };
}

const live = new Set<{ el: HTMLElement; reach: number; vertical: boolean }>();
let frame = 0, px = -1e6, py = -1e6;
const still = () => typeof matchMedia === 'function' && (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches)
  || (typeof document !== 'undefined' && (document.documentElement.dataset.motion === 'reduce' || document.documentElement.dataset.calm === 'on'));
const paint = () => {
  frame = 0;
  const quiet = still();
  for (const g of live) {
    const bar = g.el.querySelector('.resize-grip-bar');
    if (!(bar instanceof HTMLElement)) continue;
    if (quiet) { g.el.style.setProperty('--grip-on', '0'); continue; }
    const { at, on } = gripLight(bar.getBoundingClientRect(), px, py, g.reach, g.vertical);
    g.el.style.setProperty('--grip-at', `${(at * 100).toFixed(2)}%`);
    g.el.style.setProperty('--grip-on', String(on));
  }
};
const followMove = (e: globalThis.PointerEvent) => { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; if (!frame) frame = requestAnimationFrame(paint); };
const followLeave = () => { px = py = -1e6; if (!frame) frame = requestAnimationFrame(paint); };
function join(g: { el: HTMLElement; reach: number; vertical: boolean }) {
  if (!live.size) { addEventListener('pointermove', followMove, { passive: true }); document.addEventListener('pointerleave', followLeave); }
  live.add(g);
}
function part(g: { el: HTMLElement; reach: number; vertical: boolean }) {
  live.delete(g);
  if (!live.size) { removeEventListener('pointermove', followMove); document.removeEventListener('pointerleave', followLeave); if (frame) cancelAnimationFrame(frame); frame = 0; }
}

export interface ResizeGripProps {
  /** What it resizes, for its name: "Resize the settings". */
  label: string;
  /** Which edge of the panel it sits on; dragging away from the panel grows it. */
  edge: GripEdge;
  /** The size now, in pixels. */
  value: number;
  min: number;
  max: number;
  onChange: (px: number) => void;
  /** Double-click or Enter puts this back. */
  defaultValue?: number;
  /** Pixels an arrow moves (Shift: four times). Default 16. */
  step?: number;
  /** The id of the panel it resizes. */
  controls?: string;
  className?: string;
}

export function ResizeGrip({ label, edge, value, min, max, onChange, defaultValue, step = 16, controls, className }: ResizeGripProps) {
  const start = useRef<{ at: number; size: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const vertical = edge === 'top' || edge === 'bottom';
  const sign = edge === 'top' || edge === 'left' ? -1 : 1;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const g = { el, reach: 96, vertical: !vertical };
    join(g);
    return () => part(g);
  }, [vertical]);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    captureDrag(e);
    start.current = { at: vertical ? e.clientY : e.clientX, size: value };
    e.currentTarget.dataset.dragging = '';
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current && e.pointerType === 'mouse' && (e.buttons & 1) === 0) { up(e); return; } // released where we didn't see it
    const s = start.current; if (!s) return;
    const d = ((vertical ? e.clientY : e.clientX) - s.at) * sign;
    const next = clampSize(s.size + d, min, max);
    if (next !== value) onChange(next);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => { start.current = null; delete e.currentTarget.dataset.dragging; e.currentTarget.releasePointerCapture?.(e.pointerId); };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = gripKey(e.key, value, edge, min, max, e.shiftKey, step, defaultValue);
    if (next === null) return;
    e.preventDefault();
    if (next !== value) onChange(next);
  };
  return (
    <div ref={root} className={['resize-grip', className].filter(Boolean).join(' ')} data-edge={edge} role="separator" tabIndex={0}
      aria-orientation={vertical ? 'horizontal' : 'vertical'} aria-label={label} aria-controls={controls}
      aria-valuemin={Math.round(min)} aria-valuemax={Math.round(Math.max(min, max))} aria-valuenow={Math.round(value)} aria-valuetext={`${Math.round(value)} pixels`}
      title={`${label}: drag, or arrows${defaultValue !== undefined ? '; double-click puts it back' : ''}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={key}
      onDoubleClick={defaultValue !== undefined ? () => onChange(clampSize(defaultValue, min, max)) : undefined}>
      <span className="resize-grip-bar" aria-hidden="true" />
    </div>
  );
}
