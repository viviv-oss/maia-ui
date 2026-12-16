// maia-ui WindowGrip, new in maia-ui (not in merope), in the style of ResizeGrip and merope's prefs panes @
// snapshot/flow-engine (df1621e). The corner you drag to resize a whole window that draws its own frame, such as a plugin's editor
// inside a DAW (Logic and Live let a plugin's editor resize but often show no grip). New in maia-ui (15 Dec 2026),
// built here for beleb's plugin; ResizeGrip (one edge of a panel, one size) is its sibling. It resizes nothing
// itself: it reports the width and height asked for, and the app passes that on (to its host, a dialog).
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { captureDrag } from '../../lib/dragLock';

export interface WindowSize { width: number; height: number }

export interface WindowGripProps {
  /** The size now. */
  width: number;
  height: number;
  /** Smallest and largest sizes allowed. Defaults: 320 x 200 and no largest. */
  min?: WindowSize;
  max?: WindowSize;
  /** Called while dragging (at most once a frame) and on each key press, with the size asked for. */
  onResize: (size: WindowSize) => void;
  /** A drag ended or a key resized: a good moment to save the size. */
  onResizeEnd?: (size: WindowSize) => void;
  /** Double-click or Enter puts this back. */
  defaultSize?: WindowSize;
  /** Pixels per arrow press (Shift: five times as far). Default 20. */
  step?: number;
  /** What a screen reader says. Default "Resize window". */
  label?: string;
  className?: string;
}

/** The size a drag of (dx, dy) from `start` asks for, inside min and max, in whole pixels. Pure (tested). */
export function windowGripSize(start: WindowSize, dx: number, dy: number, min: WindowSize = { width: 320, height: 200 }, max?: WindowSize): WindowSize {
  const fit = (v: number, lo: number, hi = Infinity) => Math.round(Math.min(Math.max(lo, hi), Math.max(lo, v)));
  return { width: fit(start.width + dx, min.width, max?.width), height: fit(start.height + dy, min.height, max?.height) };
}

/** How far an arrow key moves the corner, or null for any other key. Pure (tested). */
export function windowGripKey(key: string, shift: boolean, step = 20): { dx: number; dy: number } | null {
  const d = shift ? step * 5 : step;
  switch (key) {
    case 'ArrowRight': return { dx: d, dy: 0 };
    case 'ArrowLeft': return { dx: -d, dy: 0 };
    case 'ArrowDown': return { dx: 0, dy: d };
    case 'ArrowUp': return { dx: 0, dy: -d };
    default: return null;
  }
}

export function WindowGrip({ width, height, min, max, onResize, onResizeEnd, defaultSize, step = 20, label = 'Resize window', className }: WindowGripProps) {
  // Screen coordinates: the grip rides the window's corner as it grows, the pointer on screen doesn't.
  const drag = useRef<{ x: number; y: number; start: WindowSize; last: WindowSize; frame: number } | null>(null);
  const finish = (s: WindowSize) => { onResize(s); onResizeEnd?.(s); };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    captureDrag(e);
    const start = { width, height };
    drag.current = { x: e.screenX, y: e.screenY, start, last: start, frame: 0 };
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.frame) cancelAnimationFrame(d.frame);
    finish(d.last);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) { up(); return; }  // released where we didn't see it
    d.last = windowGripSize(d.start, e.screenX - d.x, e.screenY - d.y, min, max);
    if (!d.frame) d.frame = requestAnimationFrame(() => { d.frame = 0; onResize(d.last); });
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' && defaultSize) { e.preventDefault(); finish(windowGripSize(defaultSize, 0, 0, min, max)); return; }
    const k = windowGripKey(e.key, e.shiftKey, step);
    if (!k) return;
    e.preventDefault();
    finish(windowGripSize({ width, height }, k.dx, k.dy, min, max));
  };
  return (
    <button type="button" className={`window-grip${className ? ` ${className}` : ''}`} aria-label={label}
      aria-description={`${width} by ${height}. Arrow keys resize, Shift for bigger steps${defaultSize ? ', Enter for the default size' : ''}.`}
      title="Drag to resize" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      onDoubleClick={defaultSize ? () => finish(windowGripSize(defaultSize, 0, 0, min, max)) : undefined}>
      <span className="window-grip-mark" aria-hidden="true" />
    </button>
  );
}
