// ResizeGrip is new in maia-ui (not in merope), on the hairline dividers of merope's prefs panes @ snapshot/flow-engine
// (df1621e), like SplitPane's. Made 14 Dec 2026 for holo-arsenal's dock, whose height is the person's to choose.
// A thin grip on one edge of a panel that changes its size: drag it, or focus it and use the arrows (Shift for bigger
// steps), Home and End for the ends; double-click or Enter puts the size back. The app owns the size (and where it is
// kept); the grip clamps it to [min, max]. A separator to assistive tech, with its value in pixels.
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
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
  const vertical = edge === 'top' || edge === 'bottom';
  const sign = edge === 'top' || edge === 'left' ? -1 : 1;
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
    <div className={['resize-grip', className].filter(Boolean).join(' ')} data-edge={edge} role="separator" tabIndex={0}
      aria-orientation={vertical ? 'horizontal' : 'vertical'} aria-label={label} aria-controls={controls}
      aria-valuemin={Math.round(min)} aria-valuemax={Math.round(Math.max(min, max))} aria-valuenow={Math.round(value)} aria-valuetext={`${Math.round(value)} pixels`}
      title={`${label}: drag, or arrows${defaultValue !== undefined ? '; double-click puts it back' : ''}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={key}
      onDoubleClick={defaultValue !== undefined ? () => onChange(clampSize(defaultValue, min, max)) : undefined}>
      <span className="resize-grip-bar" aria-hidden="true" />
    </div>
  );
}
