// PaneTools (new in maia-ui, in the style of merope's controls @ snapshot/flow-engine): the controls for a page that fills one pane (a frame, a review pane): ZoomControl with
// pinch / ctrl+wheel zoom for just that pane, CollapseCard (a card whose header folds it), FloatingBar (a bar that
// stays in view while the pane scrolls) and PaneOverlay (a focus pop-up centred in the pane, not the window).
// Brand-neutral, dark by the tokens, quiet under Reduce Motion.
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { ChevronUpIcon, CloseIcon, NextIcon, PreviousIcon } from './Icons';
import { IconButton, PillButton } from './Buttons';

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

/** Keep a zoom level inside [ZOOM_MIN, ZOOM_MAX] and to two places; NaN is 1. */
export function clampZoom(z: number): number {
  return Number.isFinite(z) ? Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100 : 1;
}
/** The next preset above (dir 1) or below (dir -1) the current zoom. */
export function stepZoom(z: number, dir: 1 | -1): number {
  const next = dir > 0 ? ZOOM_STEPS.find((s) => s > z + 0.001) : [...ZOOM_STEPS].reverse().find((s) => s < z - 0.001);
  return clampZoom(next ?? z);
}
/** The zoom after a wheel event with ctrl held (a trackpad pinch arrives as one): smooth, 1 % per delta unit, capped. */
export function wheelZoom(z: number, deltaY: number): number {
  return clampZoom(z * Math.exp(-Math.max(-60, Math.min(60, deltaY)) * 0.01));
}
export function zoomLabel(z: number): string { return `${Math.round(z * 100)}%`; }

/** Pinch (ctrl+wheel, and Safari's gesture events) and ⌘/Ctrl + - 0 on the document it runs in, calling onZoom. It stops
 *  the browser zooming the whole page. Attach it inside the pane's own document (a frame), so a neighbour is untouched. */
export function usePinchZoom(zoom: number, onZoom: (z: number) => void, target?: HTMLElement | null) {
  const z = useRef(zoom); z.current = zoom;
  const set = useRef(onZoom); set.current = onZoom;
  useEffect(() => {
    const el: HTMLElement | Document = target ?? document;
    const wheel = (e: Event) => { const w = e as WheelEvent; if (!w.ctrlKey) return; w.preventDefault(); set.current(wheelZoom(z.current, w.deltaY)); };
    let base = 1;
    const start = (e: Event) => { e.preventDefault(); base = z.current; };
    const change = (e: Event) => { e.preventDefault(); set.current(clampZoom(base * ((e as unknown as { scale: number }).scale || 1))); };
    const key = (e: Event) => {
      const k = e as KeyboardEvent;
      if (!(k.metaKey || k.ctrlKey) || k.altKey) return;
      if (k.key === '=' || k.key === '+') { k.preventDefault(); set.current(stepZoom(z.current, 1)); }
      else if (k.key === '-') { k.preventDefault(); set.current(stepZoom(z.current, -1)); }
      else if (k.key === '0') { k.preventDefault(); set.current(1); }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('gesturestart', start);
    el.addEventListener('gesturechange', change);
    document.addEventListener('keydown', key);
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('gesturestart', start); el.removeEventListener('gesturechange', change); document.removeEventListener('keydown', key); };
  }, [target]);
}

export interface ZoomControlProps {
  zoom: number;
  onZoom: (z: number) => void;
  /** The zoom "fit" goes to (default 1). */
  fit?: number;
  label?: string;
}
/** − 100 % + Fit: the pane's zoom. The percentage button also resets to Fit. */
export function ZoomControl({ zoom, onZoom, fit = 1, label = 'Zoom' }: ZoomControlProps) {
  return (
    <div className="zoom-control" role="group" aria-label={label}>
      <IconButton size="sm" aria-label="Zoom out" title="Zoom out (⌘ −)" disabled={zoom <= ZOOM_MIN} onClick={() => onZoom(stepZoom(zoom, -1))}>
        <span aria-hidden="true">−</span>
      </IconButton>
      <output className="zoom-control-value" aria-live="polite">{zoomLabel(zoom)}</output>
      <IconButton size="sm" aria-label="Zoom in" title="Zoom in (⌘ +)" disabled={zoom >= ZOOM_MAX} onClick={() => onZoom(stepZoom(zoom, 1))}>
        <span aria-hidden="true">+</span>
      </IconButton>
      <PillButton size="sm" title="Back to fit (⌘ 0)" disabled={zoom === fit} onClick={() => onZoom(fit)}>Fit</PillButton>
    </div>
  );
}

export interface CollapseCardProps {
  id?: string;
  title: ReactNode;
  /** A line under the title. */
  note?: ReactNode;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** Controls at the right of the header (they do not toggle the card). */
  actions?: ReactNode;
  /** `data-*` style marks: picked, default. */
  marks?: Record<string, string | boolean | undefined>;
  className?: string;
  children: ReactNode;
}
/** A distinct card with a header that folds it. Controlled, so a page can collapse or expand them all. */
export function CollapseCard({ id, title, note, open, onOpen, actions, marks, className, children }: CollapseCardProps) {
  const uid = useId();
  const bodyId = `${uid}-body`;
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(marks ?? {})) if (v) data[`data-${k}`] = v === true ? '' : String(v);
  return (
    <section id={id} className={`collapse-card${className ? ` ${className}` : ''}`} data-open={open} {...data}>
      <header className="collapse-card-head">
        <button type="button" className="collapse-card-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => onOpen(!open)}>
          <span className="collapse-card-chevron" aria-hidden="true"><ChevronUpIcon size={14} /></span>
          <span className="collapse-card-title">{title}</span>
        </button>
        {note ? <span className="collapse-card-note">{note}</span> : null}
        {actions ? <span className="collapse-card-actions">{actions}</span> : null}
      </header>
      <div className="collapse-card-body" id={bodyId} hidden={!open}>{children}</div>
    </section>
  );
}

export interface FloatingBarProps {
  label: string;
  /** Where it sits in the pane (default bottom). */
  edge?: 'top' | 'bottom';
  children: ReactNode;
  className?: string;
}
/** A glass bar stuck to the top or bottom of the pane that scrolls, always in view. Wrap its controls in it. */
export function FloatingBar({ label, edge = 'bottom', children, className }: FloatingBarProps) {
  return <div className={`floating-bar${className ? ` ${className}` : ''}`} data-edge={edge} role="toolbar" aria-label={label}>{children}</div>;
}

export interface PaneOverlayProps {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  /** Step to the previous / next item (arrow keys too). Leave out for none. */
  onPrev?: () => void;
  onNext?: () => void;
  /** "2 of 3" and the like, between the arrows. */
  position?: ReactNode;
  /** Controls in the header, before the arrows. */
  actions?: ReactNode;
  /** Scales the content (the pane's zoom). */
  zoom?: number;
  children: ReactNode;
}
/** A focus pop-up centred in the pane it is rendered in (a frame's page is that pane; elsewhere give the parent
 *  position: relative and it covers the parent): Escape or the backdrop closes, ← → step through items. */
export function PaneOverlay({ open, title, onClose, onPrev, onNext, position, actions, zoom = 1, children }: PaneOverlayProps) {
  const box = useRef<HTMLDivElement>(null);
  const cbs = useRef({ onClose, onPrev, onNext }); cbs.current = { onClose, onPrev, onNext };
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      // A dialog opened from inside the pop-up (Record picks) keeps its own Escape and arrows.
      if ([...document.querySelectorAll('dialog[open], [aria-modal="true"]')].some((d) => d !== box.current)) return;
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cbs.current.onClose(); }
      else if (!typing && e.key === 'ArrowLeft' && cbs.current.onPrev) { e.preventDefault(); cbs.current.onPrev(); }
      else if (!typing && e.key === 'ArrowRight' && cbs.current.onNext) { e.preventDefault(); cbs.current.onNext(); }
    };
    addEventListener('keydown', key, true);
    return () => { removeEventListener('keydown', key, true); if (before && document.contains(before)) before.focus(); };
  }, [open]);
  if (!open) return null;
  const style = { '--pane-zoom': zoom } as CSSProperties;
  return (
    <div className="pane-overlay" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pane-overlay-box" ref={box} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} tabIndex={-1}>
        <header className="pane-overlay-head">
          <b className="pane-overlay-title">{title}</b>
          {actions}
          {onPrev || onNext ? (
            <span className="pane-overlay-steps">
              <IconButton size="sm" aria-label="Previous" title="Previous (←)" disabled={!onPrev} onClick={onPrev}><PreviousIcon size={14} /></IconButton>
              {position ? <span className="pane-overlay-pos">{position}</span> : null}
              <IconButton size="sm" aria-label="Next" title="Next (→)" disabled={!onNext} onClick={onNext}><NextIcon size={14} /></IconButton>
            </span>
          ) : null}
          <IconButton size="sm" aria-label="Close" title="Close (Esc)" onClick={onClose}><CloseIcon size={14} /></IconButton>
        </header>
        <div className="pane-overlay-body" style={style}>{children}</div>
      </div>
    </div>
  );
}
