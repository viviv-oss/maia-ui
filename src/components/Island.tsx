// New in maia-ui (not in merope @ snapshot/flow-engine), 15 Dec 2026: the Dynamic Island header (universal-components
// Parcel). Island: a small black pill floating at the top centre of the page in place of a header bar. At rest it holds
// a glyph, a dot and, while the page scrolls, a live line (the section in view). Pressed (or hovered with a mouse) it
// grows into a panel with whatever the page puts in it: links, view controls. Keys: Enter or Space opens, focus moves
// in and stays inside, Escape closes and returns focus to the pill. Still under Reduce Motion, Calm and the OS setting.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface IslandProps {
  /** The resting mark: a monogram or a tiny glyph (decorative; `label` names the control). */
  glyph: ReactNode;
  /** Accessible name of the pill, e.g. "Menu: links and view". */
  label: string;
  /** The live line beside the glyph while resting (the section in view). Announced politely. */
  status?: string;
  /** The dot's colour (the current branch); none when omitted. */
  dot?: string;
  /** What the open island holds. */
  children: ReactNode;
  /** Controlled open state; omit to let the island keep its own. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Open on hover with a mouse (default true). Touch and keys always open by pressing. */
  hoverOpen?: boolean;
  /** Always still (no grow animation), whatever the motion settings. */
  still?: boolean;
  /** A small control that sits beside the resting pill, always visible (a view switch, say). Keep it tiny. */
  aside?: ReactNode;
  /** One sheen across the pill on first show, to hint it can be pressed. Skipped when still, under reduced motion or Calmer. */
  shimmer?: boolean;
  className?: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Where Tab goes inside the open island: wraps at both ends. */
export function islandTab(index: number, count: number, back: boolean): number {
  if (count <= 0) return -1;
  if (index < 0) return back ? count - 1 : 0;
  return back ? (index - 1 + count) % count : (index + 1) % count;
}

export function Island({ glyph, label, status, dot, children, open: openProp, onOpenChange, hoverOpen = true, still, aside, shimmer, className }: IslandProps) {
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const set = (v: boolean) => { if (openProp === undefined) setOwn(v); onOpenChange?.(v); };
  const id = useId();
  const root = useRef<HTMLDivElement>(null), pill = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const byHover = useRef(false), leave = useRef(0);
  // pressed open: focus moves in; a click outside closes
  useEffect(() => {
    if (!open) return;
    if (!byHover.current) panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const out = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) { byHover.current = false; set(false); } };
    document.addEventListener('pointerdown', out);
    return () => document.removeEventListener('pointerdown', out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const close = (refocus: boolean) => { byHover.current = false; set(false); if (refocus) pill.current?.focus(); };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(true); return; }
    if (e.key !== 'Tab' || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
    if (!items.length) return;
    e.preventDefault();
    items[islandTab(items.indexOf(document.activeElement as HTMLElement), items.length, e.shiftKey)].focus();
  };
  const mouse = (e: React.PointerEvent) => e.pointerType === 'mouse' && hoverOpen;
  return (
    <div ref={root} className={className ? `island ${className}` : 'island'} data-open={open || undefined} data-still={still || undefined} data-shimmer={(shimmer && !still) || undefined} onKeyDown={key}
      onPointerEnter={(e) => { if (!mouse(e)) return; clearTimeout(leave.current); if (!open) { byHover.current = true; set(true); } }}
      onPointerLeave={(e) => { if (!mouse(e) || !byHover.current) return; leave.current = window.setTimeout(() => { if (byHover.current) close(false); }, 260); }}
      onFocus={() => { byHover.current = false; }}>
      <div className="island-row">
      <button ref={pill} type="button" className="island-pill" aria-label={label} aria-expanded={open} aria-controls={`${id}-panel`}
        onClick={() => { if (open && !byHover.current) close(false); else { byHover.current = false; set(true); requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()); } }}>
        <span className="island-glyph" aria-hidden="true">{glyph}</span>
        {dot ? <span className="island-dot" aria-hidden="true" style={{ background: dot, boxShadow: `0 0 8px ${dot}` }} /> : null}
        {status ? <span className="island-status">{status}</span> : null}
      </button>
      {aside ? <span className="island-aside">{aside}</span> : null}
      </div>
      <span className="sr-only" role="status" aria-live="polite">{status}</span>
      {open ? <div ref={panel} id={`${id}-panel`} className="island-panel" role="group" aria-label={label}>{children}</div> : null}
    </div>
  );
}
