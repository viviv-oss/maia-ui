// Expandable is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Expandable (new in maia-ui, 15 Dec 2026, for portfolio screenshots that were too small to read): a picture that grows
// in place to its container's full width when pressed (a view-transition morph where the browser has one, instant
// under reduced motion), and collapses on a second press, Escape or a press outside. On phones it opens instead as a
// full-width sheet with a clear close button that a downward swipe also dismisses. No heavy modal on wide screens.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from './Effects';
import { CloseIcon } from './Icons';
import { captureDrag } from '../lib/dragLock';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export interface ExpandableProps {
  /** The thumbnail. */
  src: string;
  /** A larger file for the open view (defaults to src). */
  full?: string;
  /** What it shows. Required: the picture is the content here. */
  alt: string;
  width?: number;
  height?: number;
  caption?: ReactNode;
  /** 'auto' (default): a sheet on narrow screens (max-width 760px), in place otherwise. */
  mode?: 'auto' | 'inline' | 'sheet';
  className?: string;
}

/** A downward swipe this far (px), or this fast (px/ms), dismisses the sheet. */
export function sheetDismisses(dy: number, ms: number): boolean {
  return dy > 90 || (dy > 30 && ms > 0 && dy / ms > 0.6);
}

type VT = Document & { startViewTransition?: (cb: () => void) => unknown };
/** Runs a state change inside a view transition when the browser has them and motion is allowed. */
export function morph(change: () => void, still: boolean) {
  const d = typeof document !== 'undefined' ? (document as VT) : null;
  if (!still && d?.startViewTransition) d.startViewTransition(change); else change();
}

const narrow = () => typeof matchMedia === 'function' && matchMedia('(max-width: 760px)').matches;

export function Expandable({ src, full, alt, width, height, caption, mode = 'auto', className }: ExpandableProps) {
  const still = useReducedMotion();
  const [open, setOpen] = useState<null | 'inline' | 'sheet'>(null);
  const root = useRef<HTMLElement>(null), thumb = useRef<HTMLButtonElement>(null), closeBtn = useRef<HTMLButtonElement>(null);
  const vt = `expand-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const [drag, setDrag] = useState(0);
  const start = useRef<{ y: number; t: number } | null>(null);

  const close = (focus = true) => { morph(() => setOpen(null), still); if (focus) setTimeout(() => thumb.current?.focus(), 0); };
  const toggle = () => {
    if (open) return close();
    const as = mode === 'auto' ? (narrow() ? 'sheet' : 'inline') : mode;
    morph(() => setOpen(as), still || as === 'sheet');
  };

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    const outside = (e: PointerEvent) => { if (open === 'inline' && root.current && !root.current.contains(e.target as Node)) close(false); };
    addEventListener('keydown', key); addEventListener('pointerdown', outside);
    if (open === 'sheet') closeBtn.current?.focus();
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', outside); };
  }, [open]);

  const ratio = width && height ? `${width} / ${height}` : undefined;
  const sheet = open === 'sheet' && typeof document !== 'undefined' ? createPortal(
    <div className="expand-sheet-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="expand-sheet" role="dialog" aria-modal="true" aria-label={alt} style={{ transform: drag ? `translateY(${drag}px)` : undefined }}
        onPointerDown={(e) => { start.current = { y: e.clientY, t: performance.now() }; captureDrag(e, { capture: false }); }}
        onPointerMove={(e) => { if (start.current) setDrag(Math.max(0, e.clientY - start.current.y)); }}
        onPointerUp={(e) => { const s = start.current; start.current = null; if (s && sheetDismisses(e.clientY - s.y, performance.now() - s.t)) close(); setDrag(0); }}
        onPointerCancel={() => { start.current = null; setDrag(0); }}>
        <div className="expand-sheet-bar"><span className="expand-sheet-grip" aria-hidden="true" />
          <button ref={closeBtn} type="button" className="expand-sheet-close" aria-label="Close" onClick={() => close()}><CloseIcon size={16} /></button>
        </div>
        <img src={full ?? src} alt={alt} decoding="async" />
        {caption ? <p className="expand-sheet-caption">{caption}</p> : null}
      </div>
    </div>, document.body) : null;

  return (
    <figure ref={root} className={cx('expandable', open === 'inline' && 'is-open', className)} style={{ viewTransitionName: vt } as React.CSSProperties}>
      <button ref={thumb} type="button" className="expandable-button" aria-expanded={Boolean(open)} aria-label={`${open ? 'Shrink' : 'Enlarge'}: ${alt}`} onClick={toggle}>
        <img src={open === 'inline' ? (full ?? src) : src} alt={alt} loading="lazy" decoding="async" width={width} height={height} style={{ aspectRatio: ratio }} />
      </button>
      {caption ? <figcaption>{caption}</figcaption> : null}
      {sheet}
    </figure>
  );
}
