// One drag lock for every control that is dragged (16 Dec 2026, the owner: "while I'm moving the dial, I shouldn't be
// able to select text and a label"). Scoped to the drag itself, not the page: text selection stays normal everywhere
// until a dial, knob, slider, fader, pad or grip is pressed, and comes straight back when it lets go ("that goes
// against ui ux best practices, its just on certain controls we need it, especially in plugins").
//
// While a drag is live: a selectstart guard refuses a new selection, a selectionchange guard clears any selection a
// webview still makes, and the selection already there is cleared once at the start. <html> carries
// data-maia-dragging as a marker (tests, UI); no stylesheet turns selection off page-wide with it. The lock is counted,
// so two pointers (two fingers on two faders) release it only when both lift. It lets go on pointerup, pointercancel,
// lostpointercapture and a window blur, so a drag that ends anywhere never leaves the page unselectable.
//
// Every drag control goes through captureDrag (or useDrag in drag.ts, which calls it). tests/design-rules.test.ts fails
// if a control calls setPointerCapture itself.

export const DRAG_ATTR = 'data-maia-dragging';

let held = 0;

function clearSelection() {
  try {
    const sel = document.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) sel.removeAllRanges();
  } catch { /* no document */ }
}
const guard = (e: Event) => { if (held > 0) e.preventDefault(); };
const sweep = () => { if (held > 0) clearSelection(); };

/** Is a drag lock held right now? */
export const isDragLocked = () => held > 0;

/** Refuse and clear text selection until the returned release is called (counted; release is safe to call twice). */
export function lockSelection(): () => void {
  if (typeof document === 'undefined') return () => {};
  held += 1;
  if (held === 1) {
    document.documentElement.setAttribute(DRAG_ATTR, '');
    document.addEventListener('selectstart', guard, true);
    document.addEventListener('selectionchange', sweep);
  }
  clearSelection();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    held = Math.max(0, held - 1);
    if (held === 0) {
      document.documentElement.removeAttribute(DRAG_ATTR);
      document.removeEventListener('selectstart', guard, true);
      document.removeEventListener('selectionchange', sweep);
    }
  };
}

export interface CaptureOptions {
  /** The element that takes the pointer. Default: the event's currentTarget. */
  target?: Element | null;
  /** Take pointer capture (default true). Turn it off for drags that hit-test other elements under the pointer. */
  capture?: boolean;
  /** Called once when the drag lets go, however it ends. */
  onRelease?: () => void;
}

type PointerLike = { pointerId: number; currentTarget: EventTarget | null };

/** Start a drag: take pointer capture and hold the selection lock until the pointer lifts, is cancelled or loses
 *  capture (or the window loses focus). Returns the release, for a drag that ends early on its own. */
export function captureDrag(e: PointerLike, options: CaptureOptions = {}): () => void {
  const el = (options.target ?? e.currentTarget) as Element | null;
  const id = e.pointerId;
  if (options.capture !== false) {
    try { el?.setPointerCapture?.(id); } catch { /* a synthetic or ended pointer */ }
  }
  const unlock = lockSelection();
  let done = false;
  const end = (ev?: Event) => {
    if (done) return;
    if (ev && 'pointerId' in ev && (ev as PointerEvent).pointerId !== id) return;
    done = true;
    el?.removeEventListener('lostpointercapture', end);
    for (const t of ['pointerup', 'pointercancel'] as const) removeEventListener(t, end, true);
    removeEventListener('blur', end);
    unlock();
    options.onRelease?.();
  };
  el?.addEventListener('lostpointercapture', end);
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, end, true);
  addEventListener('blur', end);
  return () => end();
}
