// Tour is new in maia-ui (not in merope), styled with merope tokens @ snapshot/flow-engine (df1621e).
// Tour (new in maia-ui, 14 Dec 2026): a short guided tour. A ring goes round one real control at a time and a small
// card beside it says what it does. Nothing is blocked: the control inside the ring works as usual, and a step can wait
// for it to be used (`done`) and then move on by itself. Escape or Skip ends it at any step. Always optional: a page
// starts it when asked, never by itself. Brand-neutral.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PillButton, PrimaryButton, TextButton } from './Buttons';

export interface TourStep {
  /** A CSS selector for the control the step is about. Left out, or not on the page: the card sits in the middle. */
  target?: string;
  title: string;
  body: ReactNode;
  /** A step that waits for something to be done: while false it has no Next, and once true the tour moves on. */
  done?: boolean;
  /** Runs when the step starts (open the drawer it points into, say). */
  enter?: () => void;
}

export interface TourProps {
  steps: readonly TourStep[];
  open: boolean;
  /** The tour ended: `finished` when its last step was passed, else it was skipped. */
  onClose: (finished: boolean) => void;
  /** Its name for screen readers ("ozo fm tour"). */
  label?: string;
  finishLabel?: string;
}

export interface TourBox { left: number; top: number; width: number; height: number }
const GAP = 14, EDGE = 12;

/** Where the card goes: under the control if it fits, else above, else beside it, always inside the window. With no
 *  control, the middle. */
export function placeTourCard(t: TourBox | null, card: { width: number; height: number }, view: { width: number; height: number }): { left: number; top: number } {
  const inX = (x: number) => Math.max(EDGE, Math.min(x, view.width - card.width - EDGE)), inY = (y: number) => Math.max(EDGE, Math.min(y, view.height - card.height - EDGE));
  if (!t) return { left: inX((view.width - card.width) / 2), top: inY((view.height - card.height) / 2) };
  const x = inX(t.left + t.width / 2 - card.width / 2), below = t.top + t.height + GAP, above = t.top - GAP - card.height;
  if (below + card.height + EDGE <= view.height) return { left: x, top: below };
  if (above >= EDGE) return { left: x, top: above };
  const right = t.left + t.width + GAP, left = t.left - GAP - card.width, y = inY(t.top + t.height / 2 - card.height / 2);
  if (right + card.width + EDGE <= view.width) return { left: right, top: y };
  if (left >= EDGE) return { left, top: y };
  return { left: x, top: inY(below) };
}

const boxOf = (sel?: string): TourBox | null => {
  const r = sel ? document.querySelector(sel)?.getBoundingClientRect() : null;
  return r && r.width > 0 && r.height > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
};
const same = (a: TourBox | null, b: TourBox | null) => a === b || (!!a && !!b && Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) < 1);

export function Tour({ steps, open, onClose, label = 'Guided tour', finishLabel = 'Done' }: TourProps) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<TourBox | null>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const card = useRef<HTMLDivElement>(null), from = useRef<Element | null>(null);
  const id = useId(), step = open ? steps[Math.min(i, steps.length - 1)] : undefined, last = i >= steps.length - 1;
  const close = useRef(onClose); close.current = onClose;
  const go = (n: number) => { if (n >= steps.length) close.current(true); else setI(Math.max(0, n)); };

  useEffect(() => {
    if (!open) return;
    setI(0); from.current = document.activeElement;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close.current(false); } };
    addEventListener('keydown', key, true);
    return () => { removeEventListener('keydown', key, true); (from.current as HTMLElement | null)?.focus?.({ preventScroll: true }); };
  }, [open]);

  // The step starts: bring its control into view and move focus to the card, so a screen reader reads it.
  useEffect(() => {
    if (!step) return;
    step.enter?.();
    const t = setTimeout(() => { if (step.target) document.querySelector(step.target)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); card.current?.focus({ preventScroll: true }); }, 60);
    return () => clearTimeout(t);
  }, [open, i]);

  // The control may move, open or appear late: follow it a few times a second (no animation loop).
  useLayoutEffect(() => {
    if (!step) return;
    const measure = () => {
      const b = boxOf(step.target), c = card.current;
      setBox((was) => (same(was, b) ? was : b));
      if (c) { const p = placeTourCard(b, { width: c.offsetWidth, height: c.offsetHeight }, { width: innerWidth, height: innerHeight }); setAt((was) => (was && Math.abs(was.left - p.left) + Math.abs(was.top - p.top) < 1 ? was : p)); }
    };
    measure();
    const t = setInterval(measure, 200);
    addEventListener('resize', measure); addEventListener('scroll', measure, true);
    return () => { clearInterval(t); removeEventListener('resize', measure); removeEventListener('scroll', measure, true); };
  }, [open, i, step?.target, step?.done]);

  // Done what the step asked: on to the next, after a moment to see it happen.
  const waited = useRef(false);
  useEffect(() => { waited.current = false; }, [open, i]);
  useEffect(() => {
    if (!step || step.done === undefined) return;
    if (!step.done) { waited.current = true; return; }
    if (!waited.current) return;
    const t = setTimeout(() => go(i + 1), 900);
    return () => clearTimeout(t);
  }, [open, i, step?.done]);

  if (!step) return null;
  const body = (
    <>
      {box && <div className="tour-ring" aria-hidden style={{ left: box.left - 6, top: box.top - 6, width: box.width + 12, height: box.height + 12 }} />}
      <div ref={card} className="tour-card" role="dialog" aria-label={label} aria-describedby={`${id}-b`} tabIndex={-1} style={at ?? { left: 0, top: 0, visibility: 'hidden' }}>
        <p className="tour-count">{i + 1} of {steps.length}</p>
        <h2 className="tour-title">{step.title}</h2>
        <div className="tour-body" id={`${id}-b`}>{step.body}</div>
        <div className="tour-actions">
          {!last && <TextButton onClick={() => close.current(false)}>Skip the tour</TextButton>}
          <span className="tour-space" />
          {i > 0 && <PillButton size="sm" onClick={() => go(i - 1)}>Back</PillButton>}
          {step.done !== false && <PrimaryButton size="sm" onClick={() => go(i + 1)}>{last ? finishLabel : 'Next'}</PrimaryButton>}
        </div>
      </div>
    </>
  );
  return typeof document === 'undefined' ? body : createPortal(body, document.body);
}
