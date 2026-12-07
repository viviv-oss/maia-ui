// SidePanel: new in maia-ui, in the style of merope's panels @ snapshot/flow-engine (df1621e). A panel that slides in
// at the right edge of the view and stays beside the page (a library, a set of
// launchers, an inspector). New in maia-ui, 7 Dec 2026, in pop chrome pick A's style (the quiet row: the controls rest
// dim and light up when the pointer or focus reaches the header; one 14 px inner edge).
//
// - Resizable: drag the grip on its left edge, or focus the grip and use the arrows (Shift: 10x), Home and End.
// - Remembers open or closed and its width per machine (sidePanel(key), localStorage).
// - Pages keep room for it: while open on a wide screen it writes its width to --side-reserve on <html>, so a page can
//   pad its scroll container (the same idea as DockDeck's --dock-reserve).
// - On a phone (under 700 px by default) it becomes a maia-ui BottomSheet: half height when open, hidden when closed.
// - Motion: a short slide in; nothing moves under Reduce Motion or Performance mode.
//
//   const panel = sidePanel('app.side.v1');
//   <SidePanel store={panel} label="Pops" title="Pops" tools={...}>...</SidePanel>
//   panel.toggle()   // from a button or a shortcut
import { useEffect, useId, useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { BottomSheet, type SheetDetent } from './BottomSheet';
import { CloseIcon } from './Icons';
import { Kbd } from './Command';

/* ---------- state (pure, tested) ---------- */

export interface SidePanelState { open: boolean; width: number }
export const SIDE_MIN = 260;
export const SIDE_MAX = 560;
export const SIDE_DEFAULT = 340;

/** A width the panel may take: within [min, max] and never more than 90% of the view. */
export function clampSideWidth(w: number, vw = Infinity, min = SIDE_MIN, max = SIDE_MAX): number {
  const top = Math.max(min, Math.min(max, Math.floor(vw * 0.9)));
  return Math.round(Math.min(top, Math.max(min, Number.isFinite(w) ? w : SIDE_DEFAULT)));
}

/** Read a saved state defensively. */
export function readSide(raw: unknown, def: Partial<SidePanelState> = {}): SidePanelState {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return { open: typeof r.open === 'boolean' ? r.open : def.open ?? false, width: clampSideWidth(typeof r.width === 'number' ? r.width : def.width ?? SIDE_DEFAULT) };
}

/** The width an arrow, Home or End key gives (null for any other key). The grip is on the left edge, so Left widens. */
export function sideKeyWidth(w: number, key: string, shift: boolean, min = SIDE_MIN, max = SIDE_MAX): number | null {
  const step = shift ? 80 : 8;
  if (key === 'ArrowLeft') return Math.min(max, w + step);
  if (key === 'ArrowRight') return Math.max(min, w - step);
  if (key === 'Home') return min;
  if (key === 'End') return max;
  return null;
}

export interface SidePanelStore {
  get(): SidePanelState;
  subscribe(f: () => void): () => void;
  set(p: Partial<SidePanelState>): void;
  open(): void;
  close(): void;
  toggle(): void;
}

const G = globalThis as { __maiaSidePanels?: Map<string, SidePanelStore> };

/** The store under a storage key (one per page load, shared by every caller). */
export function sidePanel(key = 'maia.side.v1', def: Partial<SidePanelState> = {}, storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): SidePanelStore {
  const all = (G.__maiaSidePanels ??= new Map());
  const had = all.get(key);
  if (had) return had;
  let v = (() => { try { return readSide(JSON.parse(storage?.getItem(key) ?? 'null'), def); } catch { return readSide(null, def); } })();
  const subs = new Set<() => void>();
  const store: SidePanelStore = {
    get: () => v,
    subscribe(f) { subs.add(f); return () => { subs.delete(f); }; },
    set(p) {
      const n = { ...v, ...p, width: clampSideWidth(p.width ?? v.width) };
      if (n.open === v.open && n.width === v.width) return;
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

const PHONE = '(max-width: 700px)';
function usePhone(query: string): boolean {
  return useSyncExternalStore(
    (f) => { if (typeof matchMedia !== 'function') return () => {}; const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => typeof matchMedia === 'function' && matchMedia(query).matches,
    () => false,
  );
}

export interface SidePanelProps {
  store: SidePanelStore;
  /** The panel's accessible name (and the sheet's on a phone). */
  label: string;
  /** Header title; default the label. */
  title?: ReactNode;
  /** Small controls in the header row, before Close. */
  tools?: ReactNode;
  /** The line shown in the sheet's peek row on a phone; default the title. */
  peek?: ReactNode;
  /** Write --side-reserve on <html> while open on a wide screen. Default true. */
  reserve?: boolean;
  /** When it becomes a bottom sheet. Default under 700 px. */
  phoneQuery?: string;
  className?: string;
  children: ReactNode;
}

export function SidePanel({ store, label, title, tools, peek, reserve = true, phoneQuery = PHONE, className, children }: SidePanelProps) {
  const s = useSyncExternalStore(store.subscribe, store.get, store.get);
  const phone = usePhone(phoneQuery);
  const bodyId = useId();
  const drag = useRef<{ x: number; w: number; id: number } | null>(null);

  // pages keep room for the panel
  useEffect(() => {
    if (!reserve || typeof document === 'undefined') return;
    const html = document.documentElement;
    html.style.setProperty('--side-reserve', s.open && !phone ? `${s.width}px` : '0px');
    return () => { html.style.removeProperty('--side-reserve'); };
  }, [reserve, s.open, s.width, phone]);

  // Escape closes it while focus is inside
  const onKey = (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); store.close(); } };

  if (phone) {
    const detent: SheetDetent = s.open ? 'half' : 'hidden';
    if (!s.open) return null;
    return (
      <BottomSheet label={label} detent={detent} onDetent={(d) => store.set({ open: d === 'half' || d === 'full' })}
        className={['side-sheet', className].filter(Boolean).join(' ')}
        peek={<><span className="side-panel-title">{peek ?? title ?? label}</span><span className="side-panel-tools">{tools}</span></>}>
        <div onKeyDown={onKey}>{children}</div>
      </BottomSheet>
    );
  }
  if (!s.open) return null;

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, w: s.width, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) store.set({ width: clampSideWidth(d.w + (d.x - e.clientX), innerWidth) });
  };
  const up = () => { drag.current = null; };
  const gripKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const w = sideKeyWidth(s.width, e.key, e.shiftKey);
    if (w !== null) { e.preventDefault(); store.set({ width: w }); }
  };

  return (
    <aside className={['side-panel', className].filter(Boolean).join(' ')} aria-label={label} style={{ width: s.width }} onKeyDown={onKey}>
      <div className="side-panel-grip" role="separator" aria-orientation="vertical" aria-label={`Resize ${label.toLowerCase()}`} aria-controls={bodyId}
        aria-valuenow={s.width} aria-valuemin={SIDE_MIN} aria-valuemax={SIDE_MAX} tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={gripKey} />
      <header className="side-panel-head">
        <span className="side-panel-title">{title ?? label}</span>
        <span className="side-panel-tools">
          {tools}
          <button type="button" className="dock-btn side-panel-close" aria-label={`Close ${label.toLowerCase()}`} title="Close (Esc)" onClick={() => store.close()}><CloseIcon /></button>
        </span>
      </header>
      <div id={bodyId} className="side-panel-body">{children}</div>
    </aside>
  );
}

/* ---------- LauncherRow: one tool in a side panel's list ---------- */

export interface LauncherRowProps {
  /** A small glyph (16 px). */
  icon?: ReactNode;
  title: string;
  /** One line on what it does. */
  line?: string;
  /** Its shortcut, shown as keycaps. */
  chord?: string;
  /** Open or running now (the row shows it, and the button is pressed). */
  on?: boolean;
  onToggle: () => void;
  /** Pinned rows sit first; omit onPin for a row without a pin. */
  pinned?: boolean;
  onPin?: () => void;
}

/** A launcher in a list: glyph, name, one line and its key; pressing it opens or closes the tool; a quiet pin beside. */
export function LauncherRow({ icon, title, line, chord, on = false, onToggle, pinned = false, onPin }: LauncherRowProps) {
  return (
    <li className="launcher-row" data-on={on ? '' : undefined} data-pinned={pinned ? '' : undefined}>
      <button type="button" className="launcher-main" aria-pressed={on} onClick={onToggle} title={line ? `${title}: ${line}` : title}>
        {icon ? <span className="launcher-icon" aria-hidden="true">{icon}</span> : null}
        <span className="launcher-text"><span className="launcher-title">{title}</span>{line ? <span className="launcher-line">{line}</span> : null}</span>
        {chord ? <Kbd chord={chord} className="launcher-kbd" /> : null}
      </button>
      {onPin ? (
        <button type="button" className="dock-btn launcher-pin" aria-pressed={pinned} aria-label={`${pinned ? 'Unpin' : 'Pin'} ${title}`} title={pinned ? 'Unpin' : 'Pin to the top'} onClick={onPin}>
          <svg viewBox="0 0 16 16" fill={pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2.5h4M7 2.5v4L4.5 9h7L9 6.5v-4zM8 9v4.5" /></svg>
        </button>
      ) : null}
    </li>
  );
}

/** A list of LauncherRows. */
export function LauncherList({ label, children }: { label: string; children: ReactNode }) {
  return <ul className="launcher-list" aria-label={label}>{children}</ul>;
}
