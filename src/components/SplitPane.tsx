// SplitPane (new in maia-ui, in the hairline style of merope's prefs panes @ snapshot/flow-engine): two panes side by
// side or stacked, with a divider you drag or move from the keyboard. The app owns the ratio (save it where it likes);
// the panes are named regions you can move focus into. Brand-neutral.
import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { captureDrag } from '../lib/dragLock';

export type SplitOrientation = 'row' | 'column';

/** Keep a ratio inside [min, 1 - min]. */
export function clampRatio(r: number, min = 0.15): number {
  const lo = Math.max(0, Math.min(0.49, min));
  return Number.isFinite(r) ? Math.min(1 - lo, Math.max(lo, r)) : 0.5;
}

/** The ratio a key moves the divider to, or null when the key does nothing. Arrows along the split move it 5 %
 *  (Shift: 20 %), Home and End go to the ends, Enter resets to the middle. */
export function splitKey(key: string, ratio: number, orientation: SplitOrientation, shift = false, min = 0.15): number | null {
  const step = shift ? 0.2 : 0.05;
  const back = orientation === 'row' ? 'ArrowLeft' : 'ArrowUp';
  const fwd = orientation === 'row' ? 'ArrowRight' : 'ArrowDown';
  if (key === back) return clampRatio(ratio - step, min);
  if (key === fwd) return clampRatio(ratio + step, min);
  if (key === 'Home') return clampRatio(0, min);
  if (key === 'End') return clampRatio(1, min);
  if (key === 'Enter') return 0.5;
  return null;
}

export interface SplitPaneProps {
  label: string;
  orientation: SplitOrientation;
  /** First pane's share, 0..1. */
  ratio: number;
  onRatio: (ratio: number) => void;
  first: ReactNode;
  second: ReactNode;
  firstLabel: string;
  secondLabel: string;
  /** Smallest share either pane may get. Default 0.15. */
  min?: number;
  className?: string;
}

/** Two named panes and a divider (role="separator", focusable): drag it, or arrows, Shift+arrows, Home, End; Enter or a
 *  double-click puts it back in the middle. Each pane is a region with tabIndex -1, so an app can move focus into it
 *  (`[data-pane="first"]`, `[data-pane="second"]`). */
export function SplitPane({ label, orientation, ratio, onRatio, first, second, firstLabel, secondLabel, min = 0.15, className }: SplitPaneProps) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const r = clampRatio(ratio, min);
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const b = root.current?.getBoundingClientRect();
    if (!b) return r;
    return clampRatio(orientation === 'row' ? (e.clientX - b.left) / Math.max(1, b.width) : (e.clientY - b.top) / Math.max(1, b.height), min);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = splitKey(e.key, r, orientation, e.shiftKey, min);
    if (n === null) return;
    e.preventDefault();
    onRatio(n);
  };
  const style = { '--split-a': `${r * 100}%` } as CSSProperties;
  return (
    <div ref={root} className={`split-pane${className ? ` ${className}` : ''}`} data-orientation={orientation} role="group" aria-label={label} style={style}>
      <section className="split-pane-a" data-pane="first" aria-label={firstLabel} tabIndex={-1}>{first}</section>
      <div className="split-pane-divider" role="separator" tabIndex={0} aria-label={`Resize ${firstLabel} and ${secondLabel}`}
        aria-orientation={orientation === 'row' ? 'vertical' : 'horizontal'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r * 100)}
        onKeyDown={key} onDoubleClick={() => onRatio(0.5)}
        onPointerDown={(e) => { if (e.button !== 0) return; drag.current = true; captureDrag(e); }}
        onPointerMove={(e) => { if (drag.current) onRatio(at(e)); }}
        onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        <span aria-hidden="true" />
      </div>
      <section className="split-pane-b" data-pane="second" aria-label={secondLabel} tabIndex={-1}>{second}</section>
    </div>
  );
}
