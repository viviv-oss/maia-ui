// BottomSheet: a phone's controls over full-screen visuals. New in maia-ui (not in merope), 6 Dec 2026, in the style of
// merope's sheets @ snapshot/flow-engine (df1621e).
//
// - Portrait: a sheet at the bottom with detents. `peek` is a slim bar (the app's `peek` content and a grab handle),
//   `half` opens the body to half the screen, `full` to nearly all of it (the body scrolls inside), `hidden` is a
//   clean view. Drag the bar or the handle up and down; tap the handle to step up (peek → half → full → peek).
// - Landscape on a short screen: a slim side sheet on the right (`--bsheet-side`, 288 px). `peek` is a compact pill
//   in the bottom-right corner (the same peek content); `half` and `full` open the side sheet.
// - The visuals behind it are the app's: pass taps on them to `backdropTap()` (one tap: back to peek; a double tap:
//   hide; any tap while hidden: peek again).
// - Keyboard: the handle is a button (Enter or Space steps up; Arrow Up and Arrow Down move a detent; Escape goes to
//   peek). The body is `inert` and hidden from screen readers while it is closed.
// - Safe areas: padding from env(safe-area-inset-*) on the bottom and the right (the page needs viewport-fit=cover).
// - Reduce Motion (the OS, or the comfort setting) and Performance mode snap between detents instead of sliding.
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { captureDrag } from '../lib/dragLock';

export type SheetDetent = 'hidden' | 'peek' | 'half' | 'full';
export const SHEET_DETENTS: readonly SheetDetent[] = ['hidden', 'peek', 'half', 'full'];

/** Where a drag lands: a flick (fast) moves one detent in its direction; a slow drag settles on the nearest by distance. */
export function snapDetent(current: SheetDetent, dy: number, velocity: number, viewport: number): SheetDetent {
  const order: SheetDetent[] = ['peek', 'half', 'full'];
  const i = Math.max(0, order.indexOf(current === 'hidden' ? 'peek' : current));
  if (Math.abs(velocity) > 0.5) return order[Math.min(2, Math.max(0, i + (velocity < 0 ? 1 : -1)))]!; // up is negative
  const steps = Math.round(-dy / Math.max(1, viewport * 0.3));
  return order[Math.min(2, Math.max(0, i + steps))]!;
}

/** The handle's tap: one step up, from full back to peek. */
export const stepDetent = (d: SheetDetent): SheetDetent => (d === 'peek' || d === 'hidden' ? 'half' : d === 'half' ? 'full' : 'peek');

/** A tap on the visuals behind: back to peek; a double tap hides the sheet; a tap while hidden brings the peek back. */
export const backdropTap = (d: SheetDetent, double: boolean): SheetDetent => (d === 'hidden' ? 'peek' : double ? 'hidden' : 'peek');

/** Arrow keys on the handle. */
export function keyDetent(d: SheetDetent, key: string): SheetDetent | null {
  if (key === 'Escape') return d === 'peek' ? null : 'peek';
  if (key === 'ArrowUp') return d === 'full' ? null : stepDetent(d === 'hidden' ? 'peek' : d);
  if (key === 'ArrowDown') return d === 'full' ? 'half' : d === 'half' ? 'peek' : null;
  return null;
}

/** The short-landscape layout (a side sheet), as in bottom-sheet.css. */
export const SIDE_QUERY = '(orientation: landscape) and (max-height: 500px)';
/** The handle's tap in the side layout: there is no half, so it opens fully or closes to the pill. */
export const stepSide = (d: SheetDetent): SheetDetent => (d === 'half' || d === 'full' ? 'peek' : 'full');

/** Where the handle's tap goes: the side layout's step there, the portrait step otherwise. */
export const handleStep = (d: SheetDetent, side: boolean): SheetDetent => (side ? stepSide(d) : stepDetent(d));

// Whether the side layout is in force, kept live so the handle's name and its tap agree (false on the server).
const sideQuery = () => (typeof matchMedia === 'function' ? matchMedia(SIDE_QUERY) : null);
const subscribeSide = (f: () => void) => {
  const q = sideQuery();
  q?.addEventListener('change', f);
  return () => q?.removeEventListener('change', f);
};
const isSide = () => sideQuery()?.matches ?? false;
const notSide = () => false;

const DETENT_WORDS: Record<SheetDetent, string> = { hidden: 'hidden', peek: 'closed', half: 'half open', full: 'open' };

export interface BottomSheetProps {
  /** What the sheet holds, for screen readers ("Player controls"). */
  label: string;
  detent: SheetDetent;
  onDetent: (d: SheetDetent) => void;
  /** The bar shown at every detent but hidden: play, now playing, a quick action. Keep it to one row. */
  peek: ReactNode;
  /** The body: shown from half. */
  children: ReactNode;
  className?: string;
}

/** Detect a double tap from a stream of taps (pure: give it the last tap's time). */
export function isDoubleTap(last: number | null, now: number, within = 300): boolean { return last !== null && now - last <= within; }

/** A hook for the visuals behind the sheet: call the returned function from their click handler. */
export function useSheetBackdrop(detent: SheetDetent, onDetent: (d: SheetDetent) => void, within = 300): () => void {
  const last = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return () => {
    const now = performance.now();
    if (isDoubleTap(last.current, now, within)) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null; last.current = null;
      onDetent(backdropTap(detent, true));
      return;
    }
    last.current = now;
    // A single tap waits for a possible second one, so a double tap doesn't first close and then hide.
    timer.current = setTimeout(() => { timer.current = null; onDetent(backdropTap(detent, false)); }, within);
  };
}

export function BottomSheet({ label, detent, onDetent, peek, children, className }: BottomSheetProps) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; id: number; moved: boolean } | null>(null);
  const [dy, setDy] = useState(0);
  const open = detent === 'half' || detent === 'full';
  const side = useSyncExternalStore(subscribeSide, isSide, notSide);
  const next = handleStep(detent, side);

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button:not(.bsheet-handle), a, input, select, textarea, [role=slider]')) return;
    drag.current = { y: e.clientY, t: performance.now(), id: e.pointerId, moved: false };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const off = e.clientY - d.y;
    // Capture only once it is a drag, so a plain tap still reaches the handle (a captured pointer's click goes to the bar).
    if (!d.moved && Math.abs(off) > 6) { d.moved = true; captureDrag(e); }
    if (d.moved) setDy(off);
  };
  const up = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    setDy(0);
    if (!d.moved) return;
    const off = e.clientY - d.y, v = off / Math.max(1, performance.now() - d.t);
    const next = snapDetent(detent, off, v, window.innerHeight);
    if (next !== detent) onDetent(next);
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next = keyDetent(detent, e.key);
    if (next) { e.preventDefault(); onDetent(next); }
  };

  return (
    <div ref={root} className={['bsheet', className].filter(Boolean).join(' ')} data-detent={detent} data-dragging={dy !== 0 || undefined}
      role="region" aria-label={label} style={dy ? { ['--bsheet-drag' as string]: `${dy}px` } : undefined}>
      <div className="bsheet-bar" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <button type="button" className="bsheet-handle" aria-expanded={open} aria-label={`${label}: ${DETENT_WORDS[detent]}. Show ${next === 'peek' ? 'less' : 'more'}`}
          onClick={() => { if (!drag.current) onDetent(next); }} onKeyDown={key}>
          <span aria-hidden className="bsheet-grip" />
        </button>
        <div className="bsheet-peek">{peek}</div>
      </div>
      <div className="bsheet-body" inert={!open} aria-hidden={!open || undefined}>{children}</div>
    </div>
  );
}
