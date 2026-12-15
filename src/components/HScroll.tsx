// HScroll is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// HScroll is new in maia-ui (15 Dec 2026): a horizontal strip (card rails, swimlanes, wide rows) that shows when there
// is more. It sits on ScrollArea, which keeps its drawn bar and soft edge fades; HScroll adds a flex row and two round
// IconButton arrows that appear only on the sides that hide content. One press scrolls most of the visible width, so
// one item of context stays in view. The region is focusable, so the arrow keys scroll it too. Inactive arrows are out
// of the tab order and hidden from screen readers. Reduced motion (the OS setting or maia's comfort setting) jumps
// instead of gliding.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { comfortMotionReduced } from '../theme/comfort';
import { IconButton } from './Buttons';
import { ChevronUpIcon } from './Icons';
import { ScrollArea } from './Lists';

/* The maths (no DOM, no React) ------------------------------------------- */

/** Pixels of slack before a side counts as hiding content: sub-pixel widths and snapping never land exactly on 0. */
export const HSCROLL_SLACK = 4;

export interface HScrollEdges { left: boolean; right: boolean }

/** Which sides of a horizontal strip hide content. Non-finite or negative sizes count as nothing hidden. */
export function hscrollEdges(scrollLeft: number, clientWidth: number, scrollWidth: number, slack = HSCROLL_SLACK): HScrollEdges {
  const ok = (n: number) => Number.isFinite(n) && n >= 0;
  if (!ok(scrollLeft) || !ok(clientWidth) || !ok(scrollWidth)) return { left: false, right: false };
  return { left: scrollLeft > slack, right: scrollLeft + clientWidth < scrollWidth - slack };
}

/** Same sides: lets the state setter skip a render when nothing flipped. */
export const hscrollSameEdges = (a: HScrollEdges, b: HScrollEdges): boolean => a.left === b.left && a.right === b.right;

/** How far one arrow press scrolls: `step` (a share of the visible width, clamped to 0.1..1; 0.85 if broken), signed
 *  by direction, in whole pixels. */
export function hscrollAmount(clientWidth: number, step: number, dir: -1 | 1): number {
  const s = Number.isFinite(step) ? Math.min(1, Math.max(0.1, step)) : 0.85;
  return dir * Math.round(Math.max(0, clientWidth) * s);
}

/** Scroll a strip by one arrow press: smooth, or a jump when motion is reduced. */
export function hscrollBy(el: Pick<HTMLElement, 'clientWidth' | 'scrollBy'>, step: number, dir: -1 | 1, reduce: boolean): void {
  el.scrollBy({ left: hscrollAmount(el.clientWidth, step, dir), behavior: reduce ? 'auto' : 'smooth' });
}

/** Reduced motion from the OS or from maia's comfort setting. */
const motionReduced = () => {
  try { if (comfortMotionReduced()) return true; } catch { /* no comfort store */ }
  try { return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true; } catch { return false; }
};

/* The strip --------------------------------------------------------------- */

export interface HScrollProps {
  children: ReactNode;
  /** Names the scrolling region for screen readers (default "Scrollable content"). */
  label?: string;
  /** Share of the visible width one arrow press scrolls (default 0.85, clamped 0.1..1). */
  step?: number;
  /** Fade the edges that hide content (ScrollArea's fades). Default true. */
  fade?: boolean;
  /** On the outer wrapper. */
  className?: string;
  /** On the flex row (your own gap or padding). */
  trackClassName?: string;
  style?: CSSProperties;
}

export function HScroll({ children, label = 'Scrollable content', step = 0.85, fade = true, className, trackClassName, style }: HScrollProps) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<HScrollEdges>({ left: false, right: false });
  const view = () => root.current?.querySelector<HTMLDivElement>('.scroll-view') ?? null;

  const measure = useCallback(() => {
    const el = root.current?.querySelector<HTMLDivElement>('.scroll-view');
    if (!el) return;
    const next = hscrollEdges(el.scrollLeft, el.clientWidth, el.scrollWidth);
    setEdge((e) => (hscrollSameEdges(e, next) ? e : next));
  }, []);

  useEffect(() => {
    const el = view();
    const row = track.current;
    if (!el || !row) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    const watch = () => { if (ro) for (const c of Array.from(row.children)) ro.observe(c); };
    ro?.observe(el);
    watch();
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => { measure(); watch(); }) : null;
    mo?.observe(row, { childList: true });
    return () => { el.removeEventListener('scroll', measure); ro?.disconnect(); mo?.disconnect(); };
  }, [measure]);

  // An arrow that held focus as its side ran out (scrolled to the end) would leave focus on a hidden control:
  // hand it to the strip instead, so keyboard users keep their place.
  useEffect(() => {
    const a = typeof document !== 'undefined' ? document.activeElement : null;
    if (!(a instanceof HTMLElement) || !a.classList.contains('hscroll-arrow') || !root.current?.contains(a)) return;
    const side = a.dataset.side;
    if ((side === 'left' && !edge.left) || (side === 'right' && !edge.right)) view()?.focus({ preventScroll: true });
  }, [edge.left, edge.right]);

  const go = (dir: -1 | 1) => { const el = view(); if (el) hscrollBy(el, step, dir, motionReduced()); };

  return (
    <div
      ref={root}
      className={['hscroll', className].filter(Boolean).join(' ')}
      data-can-left={edge.left || undefined}
      data-can-right={edge.right || undefined}
      style={style}
    >
      <ScrollArea label={label} direction="horizontal" fade={fade}>
        <div ref={track} className={['hscroll-track', trackClassName].filter(Boolean).join(' ')}>{children}</div>
      </ScrollArea>
      <IconButton size="sm" className="hscroll-arrow" data-side="left" aria-label="Scroll left"
        tabIndex={edge.left ? 0 : -1} aria-hidden={!edge.left || undefined} onClick={() => go(-1)}>
        <ChevronUpIcon size={14} className="hscroll-chevron" />
      </IconButton>
      <IconButton size="sm" className="hscroll-arrow" data-side="right" aria-label="Scroll right"
        tabIndex={edge.right ? 0 : -1} aria-hidden={!edge.right || undefined} onClick={() => go(1)}>
        <ChevronUpIcon size={14} className="hscroll-chevron" />
      </IconButton>
    </div>
  );
}
