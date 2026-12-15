// Popover is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Popover is new in maia-ui (15 Dec 2026).
// A small glass layer tied to a control: a filter panel, a details card, a picker's list. It is drawn into
// document.body (or a twin shadow root, through PanelPortal's portalTarget), opens below its anchor, flips above when
// there is no room below, keeps inside the viewport, and scrolls when it fits neither side whole. A press outside or
// Escape closes it, with the reason; Escape is caught before a dialog underneath, which stays open, but after a control
// inside the popover that uses Escape itself, and focus goes back to the anchor. A thin spectrum edge marks the side that faces the anchor. Menus of actions are Menu and Dropdown
// (Overlays.tsx); this is for anything else that floats.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { placePanelFit, portalTarget, type PanelPrefer } from './PanelPortal';
import { inside } from '../inside';

export type PopoverCloseReason = 'escape' | 'outside';

/** Space between the anchor and the popover, and the margin kept from the viewport's edges. */
export const POPOVER_GAP = 6, POPOVER_EDGE = 8;
/** The popover is never squeezed shorter than this; its content scrolls instead. */
export const POPOVER_MIN_ROOM = 80;

export interface PopoverBox { left: number; top: number; right: number; bottom: number; width: number; height: number }
export interface PopoverPlace { left: number; top: number; width: number; maxHeight: number; above: boolean }

export interface PopoverPlaceOptions {
  /** Tallest it may grow before its content scrolls. */
  maxHeight: number;
  /** Take the anchor's width (true) or use it only as a minimum. */
  matchWidth: boolean;
  /** Open below (default) or above, flipping when the preferred side has no room. */
  prefer?: PanelPrefer;
  /** Line up with the anchor's left edge (default) or its right edge. */
  align?: 'start' | 'end';
}

/** Where a popover goes beside an anchor. `contentHeight` and `contentWidth` are its natural size. Pure (tested). The
 *  side comes from placePanelFit: the preferred side when it fits, else the other, else the roomier one, scrolling. */
export function placePopover(anchor: PopoverBox, contentHeight: number, contentWidth: number, view: { width: number; height: number }, opts: PopoverPlaceOptions): PopoverPlace {
  const width = Math.min(opts.matchWidth ? anchor.width : Math.max(anchor.width, contentWidth), view.width - 2 * POPOVER_EDGE);
  const want = Math.min(opts.maxHeight, contentHeight + 2); // + the 1px border top and bottom
  const prefer = opts.prefer ?? 'below';
  const p = placePanelFit(anchor, width, want, view.width, view.height, POPOVER_GAP, POPOVER_EDGE, prefer);
  const above = p.top < anchor.top;
  const roomBelow = view.height - POPOVER_EDGE - (anchor.bottom + POPOVER_GAP), roomAbove = anchor.top - POPOVER_GAP - POPOVER_EDGE;
  const room = Math.max(POPOVER_MIN_ROOM, Math.floor(Math.min(opts.maxHeight, p.maxHeight ?? (above ? roomAbove : roomBelow))));
  const start = opts.align === 'end' ? anchor.right - width : anchor.left;
  const left = Math.round(Math.max(POPOVER_EDGE, Math.min(start, view.width - POPOVER_EDGE - width)));
  return { left, top: Math.round(p.top), width, maxHeight: room, above };
}

/** True when two placements are the same (so a re-measure that changes nothing does not render again). */
export const samePopoverPlace = (a: PopoverPlace | null, b: PopoverPlace) =>
  !!a && a.left === b.left && a.top === b.top && a.width === b.width && a.maxHeight === b.maxHeight && a.above === b.above;

/** Whether a press on `target` inside the popover should keep focus where it is (the anchor, say an input). Fields
 *  inside the popover still take focus when pressed. */
export function popoverHoldsFocus(target: { closest?: (s: string) => unknown } | null): boolean {
  return !target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
}

/** Open popovers, oldest first. Only the newest answers Escape, so a popover opened from inside another closes alone. */
const openStack: object[] = [];

/** Listen for what closes an open popover: a press outside (on `doc`, capture) and Escape (on `win`, capture, stopped
 *  there so listeners underneath never see it). When `ownsKey(e)` is true (focus is inside the layer itself) the window
 *  leaves Escape to the layer's own key handler (`popoverKey`), so a menu, combobox or tooltip inside it closes first.
 *  Only the newest open popover answers. Returns the cleanup. Pure of React, so it is tested with plain targets. */
export function watchPopover(win: EventTarget, doc: EventTarget, isInside: (e: Event) => boolean, onClose: (reason: PopoverCloseReason) => void, ownsKey: (e: Event) => boolean = () => false): () => void {
  const me = {};
  openStack.push(me);
  const down = (e: Event) => { if (!isInside(e)) onClose('outside'); };
  const key = (e: Event) => {
    if ((e as KeyboardEvent).key !== 'Escape' || openStack[openStack.length - 1] !== me || ownsKey(e)) return;
    e.stopPropagation();
    onClose('escape');
  };
  doc.addEventListener('pointerdown', down, true);
  win.addEventListener('keydown', key, true);
  return () => {
    const i = openStack.indexOf(me);
    if (i >= 0) openStack.splice(i, 1);
    doc.removeEventListener('pointerdown', down, true);
    win.removeEventListener('keydown', key, true);
  };
}

/** The layer's own Escape, for a key pressed with focus inside it: a control inside that already used Escape (and
 *  called preventDefault) keeps the popover open; either way the key stops here, so nothing underneath sees it.
 *  Returns true when it closed. */
export function popoverKey(e: { key: string; defaultPrevented: boolean; stopPropagation: () => void }, onClose: (reason: PopoverCloseReason) => void): boolean {
  if (e.key !== 'Escape') return false;
  e.stopPropagation();
  if (e.defaultPrevented) return false;
  onClose('escape');
  return true;
}

/** A point in the viewport as a box with no size, for `at`: a popover beside a canvas handle or a click. */
export const popoverPoint = (x: number, y: number): PopoverBox => ({ left: x, top: y, right: x, bottom: y, width: 0, height: 0 });

export interface PopoverProps {
  open: boolean;
  /** The element it hangs from. Presses on it are not outside, so the anchor's own click can toggle `open`. */
  anchor: RefObject<HTMLElement | null>;
  /** Called with why it should close; the caller sets `open` to false. */
  onClose: (reason: PopoverCloseReason) => void;
  children: ReactNode;
  /** Place it beside this box (viewport pixels) instead of the anchor's own: a handle on a canvas, a word in a text, a
   *  click (`popoverPoint`). A function is read each time it is placed, so it follows something that moves. The anchor
   *  still owns the rest: presses on it are not outside, Escape returns focus to it. */
  at?: PopoverBox | (() => PopoverBox | null);
  /** Take the anchor's width (default without `at`) or use it as a minimum and grow to the content (default with `at`). */
  matchWidth?: boolean;
  /** Tallest it may grow before its content scrolls. Default 320. */
  maxHeight?: number;
  /** Open below (default) or above the anchor; it flips when that side has no room. */
  prefer?: PanelPrefer;
  /** Line up with the anchor's left edge (default) or its right edge. */
  align?: 'start' | 'end';
  /** Called each time it opens (a sound, a count). */
  onOpen?: () => void;
  /** Its role. Default 'dialog'; a picker's list passes 'listbox'. */
  role?: string;
  /** Its accessible name. */
  label?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
}

export function Popover({
  open, anchor, onClose, children, at, matchWidth = at === undefined, maxHeight = 320, prefer = 'below', align = 'start', onOpen, role = 'dialog', label, id, className, style,
}: PopoverProps) {
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<PopoverPlace | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const opened = useRef(onOpen);
  opened.current = onOpen;

  useEffect(() => { if (open) opened.current?.(); }, [open]);
  // Close with the reason; after Escape, focus goes back to the anchor.
  const shut = (reason: PopoverCloseReason) => {
    close.current(reason);
    if (reason === 'escape') anchor.current?.focus?.();
  };

  // Measure after every render (the content can change size), and again on resize, any scroll and a size change.
  useLayoutEffect(() => {
    if (!open) { setPlace(null); return; }
    const measure = () => {
      const a = anchor.current, p = box.current;
      if (!a || !p) return;
      const target = typeof at === 'function' ? at() : at;
      const next = placePopover(target ?? a.getBoundingClientRect(), p.scrollHeight, p.offsetWidth, { width: innerWidth, height: innerHeight }, { maxHeight, matchWidth, prefer, align });
      setPlace((cur) => (samePopoverPlace(cur, next) ? cur : next));
    };
    measure();
    addEventListener('resize', measure);
    addEventListener('scroll', measure, true);
    const ro = typeof ResizeObserver !== 'undefined' && box.current ? new ResizeObserver(measure) : null;
    if (ro && box.current) ro.observe(box.current);
    return () => { removeEventListener('resize', measure); removeEventListener('scroll', measure, true); ro?.disconnect(); };
  });

  useEffect(() => {
    if (!open) return;
    return watchPopover(window, document, (e) => inside(e, box.current, anchor.current), shut, (e) => inside(e, box.current));
  }, [open, anchor]);

  if (!open) return null;
  const side = matchWidth ? 'width' : 'minWidth';
  const placed: CSSProperties = place
    ? { left: place.left, top: place.top, [side]: place.width, maxHeight: place.maxHeight }
    : { left: 0, top: 0, visibility: 'hidden', [side]: at === undefined ? anchor.current?.getBoundingClientRect().width : undefined };
  const node = (
    <div
      ref={box}
      id={id}
      role={role}
      aria-label={label}
      tabIndex={-1}
      className={['popover', className].filter(Boolean).join(' ')}
      data-side={place?.above ? 'above' : 'below'}
      data-placed={place ? 'true' : 'false'}
      style={{ ...style, ...placed }}
      // A press here keeps focus where it is (an input anchor stays focused while you scroll the list); fields inside still take it.
      onMouseDown={(e) => { if (popoverHoldsFocus(e.target as Element)) e.preventDefault(); }}
      // Escape with focus inside: here, after any control inside has had its turn (the window leaves this one to us).
      onKeyDown={(e) => { popoverKey(e, shut); }}
    >
      {children}
    </div>
  );
  return typeof document === 'undefined' ? node : createPortal(node, portalTarget(anchor.current));
}
