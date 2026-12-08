// BottomPanel: new in maia-ui (not in merope @ snapshot/flow-engine, df1621e), 7 Dec 2026, from the owner's pick in the ozo pops panel pass (ozo-pops-panel-2, option C).
// A panel across the foot of the page, in columns, that the person can dock, undock, collapse and resize:
//   - docked: spans the main area at the bottom; drag the grip on its top edge (or focus it and press Up and Down) to
//     set its height. On a wide, fine-pointer screen (1400 px and up) the page makes room for it (--bottom-reserve on
//     <html>); on a narrower screen or a touch screen it floats over the page and pushes nothing.
//   - floating: undocked into a window you drag by its header; it keeps its height and resizes from the top grip.
//   - strip: collapsed to a thin bar (the `strip` slot holds glyph buttons); one press opens it again.
//   - a phone (under 700 px) gets a BottomSheet, as SidePanel does.
// Remembers open, mode, height and where it floats per machine (bottomPanel(key), localStorage). Escape closes it.
// Columns: put anything in the body; give it `.bottom-columns` children for a row of columns, or mount a DockDeck's
// PanelDock inside (windows docked to the deck's 'panel' side then sit side by side as columns).
//
//   const panel = bottomPanel('app.bottom.v1');
//   <BottomPanel store={panel} label="Pops" title="Pops" tools={...} strip={<GlyphButtons/>}>...</BottomPanel>
//   panel.toggle()
// Brand-neutral: tokens only. A short rise and fade; 120 ms fade under Reduce Motion or Performance mode.
import { useEffect, useId, useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { calmMotion } from './Dock';
import { BottomSheet, type SheetDetent } from './BottomSheet';
import { usePresence } from './SidePanel';
import { CloseIcon } from './Icons';

/* ---------- state (pure, tested) ---------- */

export type BottomMode = 'docked' | 'floating' | 'strip';
export interface BottomPanelState { open: boolean; mode: BottomMode; height: number; at: { x: number; y: number } | null; /** Pinned only: up to the top bar, over the page (its own height kept for after). */ full?: boolean }
export const BOTTOM_MIN = 160;
export const BOTTOM_MAX = 640;
export const BOTTOM_DEFAULT = 300;
export const BOTTOM_STRIP = 44;
/** At and above this width (and a fine pointer) the page makes room; under it the panel floats over the page. */
export const BOTTOM_PUSH_MIN = 1400;

/** A height the panel may take: within [min, max] and never more than 70% of the view. */
export function clampBottomHeight(h: number, vh = Infinity, min = BOTTOM_MIN, max = BOTTOM_MAX): number {
  const top = Math.max(min, Math.min(max, Math.floor(vh * 0.7)));
  return Math.round(Math.min(top, Math.max(min, Number.isFinite(h) ? h : BOTTOM_DEFAULT)));
}

/** Read a saved state defensively. */
export function readBottom(raw: unknown, def: Partial<BottomPanelState> = {}): BottomPanelState {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const at = r.at && typeof r.at === 'object' ? (r.at as Record<string, unknown>) : null;
  const mode = r.mode === 'docked' || r.mode === 'floating' || r.mode === 'strip' ? r.mode : def.mode ?? 'docked';
  return {
    open: typeof r.open === 'boolean' ? r.open : def.open ?? false,
    mode,
    height: clampBottomHeight(typeof r.height === 'number' ? r.height : def.height ?? BOTTOM_DEFAULT),
    at: at && typeof at.x === 'number' && typeof at.y === 'number' ? { x: at.x, y: at.y } : def.at ?? null,
    full: r.full === true,
  };
}

/** The height a key moves the grip to, or null: Up grows, Down shrinks (Shift: 10x), Home the lowest, End the tallest. */
export function bottomKeyHeight(h: number, key: string, shift: boolean, min = BOTTOM_MIN, max = BOTTOM_MAX): number | null {
  const step = shift ? 80 : 8;
  if (key === 'ArrowUp') return Math.min(max, h + step);
  if (key === 'ArrowDown') return Math.max(min, h - step);
  if (key === 'Home') return min;
  if (key === 'End') return max;
  return null;
}

/** How much room the page keeps at its foot: the panel's height when docked and pushing, the strip when collapsed. Pure. */
export function bottomReserve(s: BottomPanelState, pushing: boolean): number {
  if (!pushing || !s.open) return 0;
  return s.mode === 'docked' ? s.height : s.mode === 'strip' ? BOTTOM_STRIP : 0;
}

export interface BottomPanelStore {
  get(): BottomPanelState;
  subscribe(f: () => void): () => void;
  set(p: Partial<BottomPanelState>): void;
  open(): void;
  close(): void;
  toggle(): void;
}

const G = globalThis as { __maiaBottomPanels?: Map<string, BottomPanelStore> };

/** The store under a storage key (one per page load, shared by every caller). */
export function bottomPanel(key = 'maia.bottom.v1', def: Partial<BottomPanelState> = {}, storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): BottomPanelStore {
  const all = (G.__maiaBottomPanels ??= new Map());
  const had = all.get(key);
  if (had) return had;
  let v = (() => { try { return readBottom(JSON.parse(storage?.getItem(key) ?? 'null'), def); } catch { return readBottom(null, def); } })();
  const subs = new Set<() => void>();
  const store: BottomPanelStore = {
    get: () => v,
    subscribe(f) { subs.add(f); return () => { subs.delete(f); }; },
    set(p) {
      const n: BottomPanelState = { ...v, ...p, height: clampBottomHeight(p.height ?? v.height) };
      if (n.open === v.open && n.mode === v.mode && n.height === v.height && n.at?.x === v.at?.x && n.at?.y === v.at?.y) return;
      v = n;
      try { storage?.setItem(key, JSON.stringify(v)); } catch { /* storage refused: memory only */ }
      for (const f of subs) f();
    },
    open: () => store.set({ open: true }),
    close: () => store.set({ open: false }),
    toggle: () => store.set({ open: !v.open }),
  };
  all.set(key, store);
  return store;
}

/* ---------- React ---------- */

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (f) => { if (typeof matchMedia !== 'function') return () => {}; const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => typeof matchMedia === 'function' && matchMedia(query).matches,
    () => false,
  );
}

export interface BottomPanelProps {
  store: BottomPanelStore;
  /** The panel's accessible name (and the sheet's on a phone). */
  label: string;
  title?: ReactNode;
  /** Small controls in the header row, before the dock buttons. */
  tools?: ReactNode;
  /** What the collapsed strip holds (glyph buttons). The title and the open button are always there. */
  strip?: ReactNode;
  /** Write --bottom-reserve on <html> while it pushes the page. Default true. */
  reserve?: boolean;
  /** Left edge (CSS length) of the docked panel: the width of a left rail the panel should not cover. Default 8px. */
  left?: string;
  /** When it becomes a bottom sheet. Default under 700 px. */
  phoneQuery?: string;
  /** Always there, docked across the full width: no undock, no close (Escape folds it to its strip). For a page's
   *  standing console, such as a mixer. */
  pinned?: boolean;
  /** Pinned: how far from the top of the window it stops when expanded (px). Default 56. */
  fullTop?: number;
  className?: string;
  children: ReactNode;
}

const ICON = { viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export function BottomPanel({ store, label, title, tools, strip, reserve = true, left = '8px', phoneQuery = '(max-width: 700px)', pinned = false, fullTop = 56, className, children }: BottomPanelProps) {
  const raw = useSyncExternalStore(store.subscribe, store.get, store.get);
  // pinned: always open, never floating
  const s = pinned ? { ...raw, open: true, mode: raw.mode === 'floating' ? 'docked' as const : raw.mode } : raw;
  const phone = useMedia(phoneQuery);
  const wide = useMedia(`(min-width: ${BOTTOM_PUSH_MIN}px)`);
  const fine = useMedia('(pointer: fine)');
  // a pinned panel is a standing console: it always makes room (except as a phone's sheet)
  const pushing = pinned ? !phone : wide && fine && !phone;
  const bodyId = useId();
  const grip = useRef<{ y: number; h: number; id: number } | null>(null);
  const move = useRef<{ x: number; y: number; px: number; py: number; id: number } | null>(null);
  const presence = usePresence(s.open, calmMotion() ? 120 : 220);

  useEffect(() => {
    if (!reserve || typeof document === 'undefined') return;
    const html = document.documentElement;
    html.style.setProperty('--bottom-reserve', `${bottomReserve(s, pushing)}px`);
    return () => { html.style.removeProperty('--bottom-reserve'); };
  }, [reserve, s, pushing]);

  const onKey = (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); if (pinned) store.set(s.full ? { full: false } : { mode: 'strip' }); else store.close(); } };

  if (phone) {
    if (!s.open) return null;
    const detent: SheetDetent = 'half';
    return (
      <BottomSheet label={label} detent={detent} onDetent={(d) => store.set({ open: d === 'half' || d === 'full' })} className={['bottom-sheet-pops', className].filter(Boolean).join(' ')}
        peek={<span className="bottom-panel-title">{title ?? label}</span>}>
        <div onKeyDown={onKey}>{children}</div>
      </BottomSheet>
    );
  }
  if (!presence) return null;

  const mode = s.mode;
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button !== 0) return; grip.current = { y: e.clientY, h: s.height, id: e.pointerId }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const dragGrip = (e: PointerEvent<HTMLDivElement>) => { const d = grip.current; if (d && d.id === e.pointerId) store.set({ height: clampBottomHeight(d.h + (d.y - e.clientY), innerHeight) }); };
  const upGrip = () => { grip.current = null; };
  const gripKey = (e: KeyboardEvent<HTMLDivElement>) => { const h = bottomKeyHeight(s.height, e.key, e.shiftKey); if (h !== null) { e.preventDefault(); store.set({ height: h }); } };
  const at = s.at ?? { x: Math.max(16, (typeof innerWidth === 'number' ? innerWidth : 1200) / 2 - 360), y: Math.max(16, (typeof innerHeight === 'number' ? innerHeight : 800) - s.height - 40) };
  const downHead = (e: PointerEvent<HTMLElement>) => {
    if (mode !== 'floating' || e.button !== 0 || (e.target as HTMLElement).closest('button, input, a, [role="separator"]')) return;
    move.current = { x: e.clientX, y: e.clientY, px: at.x, py: at.y, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const dragHead = (e: PointerEvent<HTMLElement>) => {
    const d = move.current;
    if (d && d.id === e.pointerId) store.set({ at: { x: Math.max(8, Math.min(innerWidth - 120, d.px + e.clientX - d.x)), y: Math.max(8, Math.min(innerHeight - 60, d.py + e.clientY - d.y)) } });
  };
  const upHead = () => { move.current = null; };

  const dockBtn = pinned ? (
    <>
      <button type="button" className="dock-btn" aria-pressed={!!s.full} aria-label={s.full ? 'Back to its own height' : 'Expand to the top of the window'} title={s.full ? 'Restore' : 'Expand'} onClick={() => store.set({ full: !s.full })}>
        <svg {...ICON}>{s.full ? <path d="M4 9.5 8 13l4-3.5M4 6.5 8 3l4 3.5" /> : <path d="M4 6.5 8 3l4 3.5M4 9.5 8 13l4-3.5" />}</svg>
      </button>
      <button type="button" className="dock-btn" aria-label="Collapse to a thin strip" title="Collapse (Esc)" onClick={() => store.set({ mode: 'strip', full: false })}><svg {...ICON}><path d="M4 6.5 8 10l4-3.5" /></svg></button>
    </>
  ) : (
    <>
      <button type="button" className="dock-btn" aria-label={mode === 'floating' ? 'Dock to the bottom' : 'Undock as a floating panel'} aria-pressed={mode === 'floating'} title={mode === 'floating' ? 'Dock to the bottom' : 'Undock'}
        onClick={() => store.set({ mode: mode === 'floating' ? 'docked' : 'floating' })}>
        <svg {...ICON}>{mode === 'floating' ? <path d="M2.5 11.5h11v2h-11zM2.5 2.5h11v7h-11z" /> : <path d="M3 3.5h10v6H3zM5.5 12.5h5" />}</svg>
      </button>
      <button type="button" className="dock-btn" aria-label="Collapse to a thin strip" title="Collapse" onClick={() => store.set({ mode: 'strip' })}><svg {...ICON}><path d="M4 6.5 8 10l4-3.5" /></svg></button>
      <button type="button" className="dock-btn bottom-panel-close" aria-label={`Close ${label.toLowerCase()}`} title="Close (Esc)" onClick={() => store.close()}><CloseIcon /></button>
    </>
  );

  if (mode === 'strip') {
    return (
      <aside className={['bottom-panel', 'bottom-panel-strip', className].filter(Boolean).join(' ')} aria-label={`${label} (collapsed)`} data-mode="strip" data-presence={presence} data-pinned={pinned || undefined} style={pinned ? { left, right: 0 } : { left }} onKeyDown={onKey}>
        <span className="bottom-panel-title">{title ?? label}</span>
        <span className="bottom-strip-slot">{strip}</span>
        <span className="bottom-panel-tools">
          <button type="button" className="dock-btn" aria-label={`Open ${label.toLowerCase()}`} title="Open" onClick={() => store.set({ mode: 'docked' })}><svg {...ICON}><path d="M4 9.5 8 6l4 3.5" /></svg></button>
          {!pinned && <button type="button" className="dock-btn bottom-panel-close" aria-label={`Close ${label.toLowerCase()}`} title="Close (Esc)" onClick={() => store.close()}><CloseIcon /></button>}
        </span>
      </aside>
    );
  }

  return (
    <aside className={['bottom-panel', className].filter(Boolean).join(' ')} aria-label={label} data-mode={mode} data-push={pushing && mode === 'docked' ? '' : undefined} data-presence={presence} data-pinned={pinned || undefined} onKeyDown={onKey}
      style={mode === 'floating' ? { height: s.height, left: at.x, top: at.y, width: 'min(760px, calc(100vw - 32px))' } : pinned ? { height: s.full ? `calc(100vh - ${fullTop}px)` : s.height, left, right: 0, zIndex: s.full ? 75 : undefined } : { height: s.height, left }}>
      <div className="bottom-panel-grip" role="separator" aria-orientation="horizontal" aria-label={`Resize ${label.toLowerCase()}`} aria-controls={bodyId}
        aria-valuenow={s.height} aria-valuemin={BOTTOM_MIN} aria-valuemax={BOTTOM_MAX} tabIndex={0}
        onPointerDown={down} onPointerMove={dragGrip} onPointerUp={upGrip} onPointerCancel={upGrip} onKeyDown={gripKey} />
      <header className="bottom-panel-head" onPointerDown={downHead} onPointerMove={dragHead} onPointerUp={upHead} onPointerCancel={upHead}>
        <span className="bottom-panel-title">{title ?? label}</span>
        <span className="bottom-panel-tools">{tools}{dockBtn}</span>
      </header>
      <div id={bodyId} className="bottom-panel-body">{children}</div>
    </aside>
  );
}

/** One column of a BottomPanel: a heading and a scrolling body. Put several in a row inside the panel. */
export function BottomColumn({ title, width = 280, grow = false, children, className }: { title?: ReactNode; width?: number; grow?: boolean; children: ReactNode; className?: string }) {
  return (
    <section className={['bottom-column', className].filter(Boolean).join(' ')} style={grow ? { flex: '1 1 0', minWidth: width } : { width }} aria-label={typeof title === 'string' ? title : undefined}>
      {title ? <h3 className="bottom-column-title">{title}</h3> : null}
      <div className="bottom-column-body">{children}</div>
    </section>
  );
}
