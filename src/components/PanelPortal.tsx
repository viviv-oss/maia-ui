// PanelPortal is new in maia-ui (not in merope), on the .volume-pop panel of MiniTransport @ snapshot/flow-engine (df1621e).
// A panel drawn into document.body, fixed beside its anchor, for popovers that sit in a container that clips (a rail, a
// scroll area, a glass card with a backdrop filter). It places itself from the anchor's rectangle when it opens and on
// resize or scroll, flipping above the anchor when there is no room below, and keeping inside the viewport.
import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react';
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
  children: ReactNode;
}

export function PanelPortal({ open, anchor, panelRef, className, width = 360, prefer = 'below', id, label, children }: PanelPortalProps) {
  const [place, setPlace] = useState<PanelPlace>({ left: -9999, top: -9999 });
  useLayoutEffect(() => {
    if (!open) return;
    const run = () => {
      const a = anchor.current?.getBoundingClientRect();
      if (!a) return;
      const el = panelRef?.current;
      setPlace(placePanel(a, el?.offsetWidth ?? width, el?.offsetHeight ?? 200, innerWidth, innerHeight, 8, 8, prefer));
    };
    run();
    const raf = requestAnimationFrame(run); // again once the panel has its real size
    addEventListener('resize', run); addEventListener('scroll', run, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', run); removeEventListener('scroll', run, true); };
  }, [open, anchor, panelRef, width, prefer]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(<div ref={panelRef} id={id} role="group" aria-label={label} className={['panel-portal', className].filter(Boolean).join(' ')} style={{ position: 'fixed', left: place.left, top: place.top, zIndex: 60 }}>{children}</div>, document.body);
}
