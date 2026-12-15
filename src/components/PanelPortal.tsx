// PanelPortal is new in maia-ui (not in merope), on the .volume-pop panel of MiniTransport @ snapshot/flow-engine (df1621e).
// A panel drawn into document.body, fixed beside its anchor, for popovers that sit in a container that clips (a rail, a
// scroll area, a glass card with a backdrop filter). It places itself from the anchor's rectangle when it opens and on
// resize or scroll, flipping above the anchor when there is no room below, and keeping inside the viewport. With `fit`,
// a panel taller than the room on either side opens on the roomier side at that height (`--panel-max-h`) and scrolls.
// An anchor inside a shadow root (a player mounted as a plugin) gets its panel in a twin shadow root on document.body
// that carries the same styles, so the panel looks the same and no transformed or clipping ancestor moves or cuts it.
import { useLayoutEffect, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export interface PanelPlace { left: number; top: number }
/** Prefer opening below the anchor (default) or above (a bottom rail's volume pop). */
export type PanelPrefer = 'below' | 'above';

/** Where a panel of `w` x `h` goes beside an anchor rect: prefer below or above, flip if it does not fit, stay in the viewport. */
export function placePanel(a: { left: number; right: number; top: number; bottom: number }, w: number, h: number, vw: number, vh: number, gap = 8, margin = 8, prefer: PanelPrefer = 'below'): PanelPlace {
  const below = a.bottom + gap;
  const above = a.top - gap - h;
  const belowFits = below + h <= vh - margin;
  const aboveFits = above >= margin;
  let top = prefer === 'above'
    ? (aboveFits ? above : belowFits ? below : Math.max(margin, above))
    : (belowFits ? below : aboveFits ? above : below);
  top = Math.max(margin, Math.min(top, vh - margin - h));
  const left = Math.max(margin, Math.min(a.left, vw - margin - w));
  return { left, top };
}

/** Like placePanel, but a panel too tall for either side goes on the roomier side at `maxHeight` (it scrolls). */
export function placePanelFit(a: { left: number; right: number; top: number; bottom: number }, w: number, h: number, vw: number, vh: number, gap = 8, margin = 8, prefer: PanelPrefer = 'below'): PanelPlace & { maxHeight?: number } {
  const roomBelow = vh - margin - (a.bottom + gap), roomAbove = a.top - gap - margin;
  if (h <= roomBelow || h <= roomAbove) return placePanel(a, w, h, vw, vh, gap, margin, prefer);
  const up = roomAbove > roomBelow, maxHeight = Math.max(80, Math.floor(up ? roomAbove : roomBelow));
  const left = Math.max(margin, Math.min(a.left, vw - margin - w));
  return { left, top: up ? Math.max(margin, a.top - gap - maxHeight) : a.bottom + gap, maxHeight };
}

const twins = new WeakMap<ShadowRoot, ShadowRoot>();
/** Where a panel for `anchor` is drawn: document.body, or for an anchor in a shadow root, a twin root with its styles. */
export function portalTarget(anchor: Element | null | undefined): Element | ShadowRoot {
  const root = anchor?.getRootNode?.();
  if (typeof ShadowRoot === 'undefined' || !(root instanceof ShadowRoot)) return document.body;
  let twin = twins.get(root);
  if (!twin) {
    const host = document.createElement('div');
    host.className = 'panel-portal-host';
    twin = host.attachShadow({ mode: 'open' });
    for (const st of root.querySelectorAll('style, link[rel="stylesheet"]')) twin.append(st.cloneNode(true));
    try { twin.adoptedStyleSheets = [...root.adoptedStyleSheets]; } catch { /* older engines */ }
    document.body.append(host);
    twins.set(root, twin);
  }
  return twin;
}

export interface PanelPortalProps {
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  panelRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  /** Used to place the panel before it has been measured. */
  width?: number;
  /** Prefer above the anchor (bottom-rail popovers). Default below. */
  prefer?: PanelPrefer;
  id?: string;
  label?: string;
  /** The panel's role. Default 'group' ('listbox' for a Select's list). */
  role?: string;
  /** Shrink to the room on the roomier side and scroll, when it fits neither side whole. */
  fit?: boolean;
  /** With `fit`: the tallest the panel gets, room or not (it scrolls past this). */
  maxHeight?: number;
  /** Extra attributes for the panel (aria-activedescendant, tabIndex, key handlers). */
  panelProps?: HTMLAttributes<HTMLDivElement>;
  children: ReactNode;
}

export function PanelPortal({ open, anchor, panelRef, className, width = 360, prefer = 'below', id, label, role = 'group', fit = false, maxHeight = Infinity, panelProps, children }: PanelPortalProps) {
  const [place, setPlace] = useState<PanelPlace & { maxHeight?: number }>({ left: -9999, top: -9999 });
  useLayoutEffect(() => {
    if (!open) return;
    const run = () => {
      const a = anchor.current?.getBoundingClientRect();
      if (!a) return;
      const el = panelRef?.current;
      // measure at full height (a shrunk panel would otherwise stay shrunk after the room grows)
      const h = el ? (fit ? Math.min(maxHeight, Math.max(el.scrollHeight, el.offsetHeight)) : el.offsetHeight) : 200;
      const p: PanelPlace & { maxHeight?: number } = (fit ? placePanelFit : placePanel)(a, el?.offsetWidth ?? width, h, innerWidth, innerHeight, 8, 8, prefer);
      setPlace(fit && maxHeight < Infinity ? { ...p, maxHeight: Math.min(p.maxHeight ?? maxHeight, maxHeight) } : p);
    };
    run();
    const raf = requestAnimationFrame(run); // again once the panel has its real size
    addEventListener('resize', run); addEventListener('scroll', run, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', run); removeEventListener('scroll', run, true); };
  }, [open, anchor, panelRef, width, prefer, fit, maxHeight]);
  if (!open || typeof document === 'undefined') return null;
  const style: CSSProperties = { position: 'fixed', left: place.left, top: place.top, zIndex: 60, ...(place.maxHeight ? { maxHeight: place.maxHeight, overflowY: 'auto' } : {}) };
  return createPortal(<div {...panelProps} ref={panelRef} id={id} role={role} aria-label={label} className={['panel-portal', className].filter(Boolean).join(' ')} style={style}>{children}</div>, portalTarget(anchor.current));
}
