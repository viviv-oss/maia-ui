// PanelLayer and FloatPanel: one shared layer for floating panels, so panels across an app never cover each other or
// the app's own band and bar, never shift the page, and behave on phones. New in maia-ui (not in merope @ snapshot/flow-engine), 15 Dec 2026.
//
//   <PanelLayer page={path} storageKey="app.panels.v1">
//     <header ref={band}/> ...  useProtectedRegion(band, 'top')   // nothing floats over the band
//     <FloatPanel id="mixer" title="Mixer" defaultRect={{ x: 24, y: 120, w: 320, h: 260 }}>...</FloatPanel>
//   </PanelLayer>
//   const panels = usePanels(); panels.toggle('mixer')            // from a button, a menu, a key
//
// - The safe region: the visible viewport (visualViewport: the on-screen keyboard and the browser's toolbars take their
//   share), less the safe-area insets, less every protected region. Written to --layer-top/-right/-bottom/-left and
//   --layer-kb on <html>, so CSS-placed overlays (a DockDeck's zones, a toast) can keep to it too.
// - Panels are overlays (position: fixed, in a portal). The page under them never moves: no reserve, no padding.
// - Move by the header, resize by the corner grip (or a docked strip's inner edge), both with pointer capture and a 6 px
//   threshold so a tap stays a tap. Snaps to edges and neighbours; drop near the left, right or bottom edge to dock.
// - Drop a panel's header on another's header to put them in one frame as tabs; drag the front tab out to detach it.
// - Never overlapping: placed oldest first, the newest gives way to the nearest free spot, folds before it overlaps.
// - Phones (narrower than PHONE_MAX): every open panel goes into one bottom sheet with snap points, one tab per panel.
// - Remembered per page (localStorage), clamped on read so a desktop layout never opens off a phone's screen.
// - Keys on a focused header: arrows move, Alt+arrows resize, Shift for bigger steps, Escape closes. Each panel is a
//   labelled non-modal dialog; the tabs are a tablist. Reduce Motion (OS or data-motion) drops the settle animation.
import {
  createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
  type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode, type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { BottomSheet, type SheetDetent } from './BottomSheet';
import { CloseIcon, PlusIcon } from './Icons';
import {
  FOLDED_H, PHONE_MAX, arrange, clampRect, panelDockAt, dockRect, floatRegion, guessEdge, keyNudge, keyboardInset, readRect,
  regionInsets, safeRegion, snapRect, type PanelEdge, type PanelSpot, type PlaceOut, type PanelGuard, type PanelRect,
} from './panelPlace';

export * from './panelPlace';

/* ---------- saved layout (pure, tested) ---------- */

export interface PanelItem { open: boolean; dock: PanelSpot; rect?: PanelRect; size?: number; group?: string; /** the person resized it: a fit panel keeps that size */ sized?: boolean }
export interface PanelPage { items: Record<string, PanelItem>; front: Record<string, string>; order: string[]; sheet: SheetDetent }
export interface PanelLayoutState { pages: Record<string, PanelPage> }

const ID = /^[\w:.\-/]{1,80}$/;
const DOCKS: readonly PanelSpot[] = ['float', 'left', 'right', 'bottom'];
const DETENTS: readonly SheetDetent[] = ['hidden', 'peek', 'half', 'full'];
export const emptyPanelPage = (): PanelPage => ({ items: {}, front: {}, order: [], sheet: 'half' });

/** Read a saved layout defensively: anything unknown falls back to the defaults. */
export function readPanels(raw: unknown): PanelLayoutState {
  const s: PanelLayoutState = { pages: {} };
  const pages = raw && typeof raw === 'object' ? (raw as { pages?: unknown }).pages : null;
  if (!pages || typeof pages !== 'object') return s;
  for (const [page, pv] of Object.entries(pages as Record<string, unknown>).slice(0, 200)) {
    if (!pv || typeof pv !== 'object') continue;
    const p = pv as Record<string, unknown>, out = emptyPanelPage();
    for (const [id, iv] of Object.entries((p.items as Record<string, unknown>) ?? {})) {
      if (!ID.test(id) || !iv || typeof iv !== 'object') continue;
      const it = iv as Record<string, unknown>;
      const rect = readRect(it.rect);
      out.items[id] = {
        open: it.open === true,
        dock: DOCKS.includes(it.dock as PanelSpot) ? (it.dock as PanelSpot) : 'float',
        ...(rect ? { rect } : {}),
        ...(typeof it.size === 'number' && Number.isFinite(it.size) && it.size > 0 ? { size: it.size } : {}),
        ...(typeof it.group === 'string' && ID.test(it.group) ? { group: it.group } : {}),
        ...(it.sized === true ? { sized: true } : {}),
      };
    }
    for (const [g, id] of Object.entries((p.front as Record<string, unknown>) ?? {})) if (ID.test(g) && typeof id === 'string' && ID.test(id)) out.front[g] = id;
    if (Array.isArray(p.order)) out.order = p.order.filter((x): x is string => typeof x === 'string' && ID.test(x)).slice(0, 100);
    if (DETENTS.includes(p.sheet as SheetDetent)) out.sheet = p.sheet as SheetDetent;
    s.pages[page] = out;
  }
  return s;
}

const groupOf = (id: string, it: PanelItem | undefined) => it?.group ?? id;

/** The groups of open panels on a page, oldest first: each with its members (in their order) and the front one. */
export function openGroups(p: PanelPage, known: readonly string[]): { group: string; members: string[]; front: string }[] {
  const ids = known.filter((id) => p.items[id]?.open);
  const rank = (id: string) => { const i = p.order.indexOf(id); return i < 0 ? -1 : i; };
  const by = new Map<string, string[]>();
  for (const id of ids) { const g = groupOf(id, p.items[id]); by.set(g, [...(by.get(g) ?? []), id]); }
  const groups = [...by.entries()].map(([group, members]) => {
    const front = members.includes(p.front[group] ?? '') ? p.front[group]! : members.reduce((a, b) => (rank(b) > rank(a) ? b : a));
    return { group, members, front, rank: Math.max(...members.map(rank)) };
  });
  return groups.sort((a, b) => a.rank - b.rank).map(({ group, members, front }) => ({ group, members, front }));
}

/** Where every open group goes in a region: docked strips first, then floats arranged in what is left (oldest first). */
export function layoutPage(p: PanelPage, known: readonly string[], region: PanelRect, defaults: Record<string, { rect: PanelRect; min?: { w: number; h: number }; foldH?: number }>): Record<string, PlaceOut & { dock: PanelSpot }> {
  const out: Record<string, PlaceOut & { dock: PanelSpot }> = {};
  const groups = openGroups(p, known);
  const strips: { dock: Exclude<PanelSpot, 'float'>; rect: PanelRect }[] = [];
  const docked = new Set<string>();
  for (const dock of ['bottom', 'left', 'right'] as const) {
    // one strip per edge: the newest group docked there wins it, older ones float again
    const g = [...groups].reverse().find((x) => p.items[x.front]?.dock === dock && !docked.has(x.group));
    if (!g) continue;
    const it = p.items[g.front]!;
    const size = it.size ?? (dock === 'bottom' ? 260 : 320);
    const inner = floatRegion(region, strips);
    const rect = dockRect(dock, size, dock === 'bottom' ? region : inner);
    strips.push({ dock, rect });
    docked.add(g.group);
    out[g.group] = { id: g.group, rect, folded: false, crowded: false, dock };
  }
  const floats = groups.filter((g) => !docked.has(g.group)).map((g) => {
    const def = defaults[g.front] ?? { rect: { x: region.x, y: region.y, w: 320, h: 240 } };
    return { id: g.group, rect: p.items[g.front]?.rect ?? def.rect, min: def.min, foldH: def.foldH };
  });
  for (const o of arrange(floats, floatRegion(region, strips))) out[o.id] = { ...o, dock: 'float' };
  return out;
}

/* ---------- the store ---------- */

export interface PanelStore {
  get(): PanelLayoutState;
  subscribe(f: () => void): () => void;
  page(page: string): PanelPage;
  update(page: string, f: (p: PanelPage) => PanelPage): void;
}

const stores = new Map<string, PanelStore>();
/** One store per storage key, shared by every PanelLayer and usePanels() that names it. */
export function panelStore(key = 'maia.panels.v1', storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): PanelStore {
  const hit = stores.get(key);
  if (hit && storage === (typeof localStorage === 'undefined' ? null : localStorage)) return hit;
  let s: PanelLayoutState;
  try { s = readPanels(JSON.parse(storage?.getItem(key) ?? 'null')); } catch { s = { pages: {} }; }
  const subs = new Set<() => void>();
  const store: PanelStore = {
    get: () => s,
    subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
    page: (page) => s.pages[page] ?? emptyPanelPage(),
    update: (page, f) => {
      s = { pages: { ...s.pages, [page]: f(store.page(page)) } };
      try { storage?.setItem(key, JSON.stringify(s)); } catch { /* storage full or blocked */ }
      for (const g of subs) g();
    },
  };
  stores.set(key, store);
  return store;
}

const touch = (p: PanelPage, id: string): PanelPage => ({ ...p, order: [...p.order.filter((x) => x !== id), id] });
const setItem = (p: PanelPage, id: string, patch: Partial<PanelItem>): PanelPage => ({ ...p, items: { ...p.items, [id]: { ...{ open: false, dock: 'float' as PanelSpot }, ...p.items[id], ...patch } } });

/** Open a panel (it comes to the front), close it (it leaves its tab group), or toggle it. */
export function openPanel(p: PanelPage, id: string): PanelPage { const g = groupOf(id, p.items[id]); return touch({ ...setItem(p, id, { open: true }), front: { ...p.front, [g]: id } }, id); }
export function closePanel(p: PanelPage, id: string): PanelPage { const { group: _g, ...rest } = p.items[id] ?? { open: false, dock: 'float' as PanelSpot }; return { ...p, items: { ...p.items, [id]: { ...rest, open: false } } }; }
/** Put `id` in `target`'s frame as a tab (it takes the frame's place and size). */
export function joinTabs(p: PanelPage, id: string, target: string): PanelPage {
  if (id === target) return p;
  const g = groupOf(target, p.items[target]);
  const t = p.items[target];
  // a member that was the old group's key hands that key to the group it joins
  let next = p;
  for (const [mid, it] of Object.entries(p.items)) if (it.group === id) next = setItem(next, mid, { group: g });
  next = setItem(next, target, { group: g });
  next = setItem(next, id, { open: true, group: g, dock: t?.dock ?? 'float', ...(t?.rect ? { rect: t.rect } : {}), ...(t?.size ? { size: t.size } : {}) });
  // a new stack starts fitting again (a fit panel's stack is as tall as its front panel's content) until it's resized
  for (const [mid, it] of Object.entries(next.items)) if (it.group === g && it.sized) next = setItem(next, mid, { sized: false });
  return touch({ ...next, front: { ...next.front, [g]: id } }, id);
}
/** Stack every panel of `from`'s frame into `target`'s frame (the + on a panel's head): the first one comes to the front. */
export function stackInto(p: PanelPage, from: string, target: string): PanelPage {
  const fg = groupOf(from, p.items[from]), tg = groupOf(target, p.items[target]);
  if (fg === tg) return p;
  const members = Object.entries(p.items).filter(([mid, it]) => it.open && groupOf(mid, it) === fg).map(([mid]) => mid);
  const first = members.includes(from) ? from : members[0];
  let next = p;
  for (const mid of [...members.filter((m) => m !== first), ...(first ? [first] : [])]) next = joinTabs({ ...next, items: { ...next.items, [mid]: { ...next.items[mid]!, group: undefined } } }, mid, target);
  return next;
}
/** Take `id` out of its frame, floating at `rect`. */
export function detachTab(p: PanelPage, id: string, rect: PanelRect): PanelPage {
  const g = groupOf(id, p.items[id]);
  const left = Object.entries(p.items).filter(([mid, it]) => mid !== id && it.open && groupOf(mid, it) === g).map(([mid]) => mid);
  const { group: _g, ...rest } = p.items[id] ?? { open: true, dock: 'float' as PanelSpot };
  let next: PanelPage = { ...p, items: { ...p.items, [id]: { ...rest, open: true, dock: 'float', rect } } };
  if (g === id && left.length) {
    // the frame was keyed on this panel: hand the key to the next member
    const heir = left[0]!;
    for (const mid of left) next = setItem(next, mid, { group: heir });
    next = { ...next, front: { ...next.front, [heir]: next.front[g] === id ? heir : (next.front[g] ?? heir) } };
  } else if (next.front[g] === id && left.length) next = { ...next, front: { ...next.front, [g]: left[left.length - 1]! } };
  return touch(next, id);
}

/* ---------- the layer ---------- */

interface PanelDef { title: string; rect: PanelRect; min?: { w: number; h: number }; docks: readonly PanelSpot[]; sheet: boolean; foldH: number }
interface LayerCtx {
  page: string;
  store: PanelStore;
  region: PanelRect;
  phone: boolean;
  placed: Record<string, PlaceOut & { dock: PanelSpot }>;
  defs: Record<string, PanelDef>;
  known: string[];
  define: (id: string, def: PanelDef) => () => void;
  guard: (el: HTMLElement, edge?: PanelEdge) => () => void;
  host: HTMLElement | null;
  /** The phone sheet's body, and the panel shown in it. */
  slot: HTMLElement | null;
  sheetFront: string | null;
  crowdedMode: 'hide' | 'overlap';
  /** Header rectangles, so a drop on a header joins its tabs. */
  heads: Map<string, HTMLElement>;
}
const Ctx = createContext<LayerCtx | null>(null);

const ZERO: PanelRect = { x: 0, y: 0, w: 0, h: 0 };
/** A protected region counts only while it shows (a caption that comes and goes); its size observer re-measures it. */
const shown = (el: HTMLElement) => !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
const toRect = (r: DOMRect | { left: number; top: number; width: number; height: number }): PanelRect => ({ x: r.left, y: r.top, w: r.width, h: r.height });

/** The safe-area insets, read through a probe (env() has no JavaScript API). */
function readInsets(probe: HTMLElement | null) {
  if (!probe || typeof getComputedStyle !== 'function') return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(probe);
  const n = (v: string) => parseFloat(v) || 0;
  return { top: n(cs.paddingTop), right: n(cs.paddingRight), bottom: n(cs.paddingBottom), left: n(cs.paddingLeft) };
}

function usePhone(max: number): boolean {
  const q = `(max-width: ${max - 0.02}px)`;
  return useSyncExternalStore(
    (f) => { if (typeof matchMedia !== 'function') return () => {}; const m = matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
    () => (typeof matchMedia === 'function' ? matchMedia(q).matches : false),
    () => false,
  );
}

export interface PanelLayerProps {
  /** The page the layout belongs to (a path); each page remembers its own. */
  page: string;
  storageKey?: string;
  /** Below this width every panel goes into one bottom sheet. */
  phoneMax?: number;
  /** The phone sheet's name for screen readers. */
  label?: string;
  /** Write the region to --layer-* on <html> (default on), for CSS-placed overlays. */
  cssVars?: boolean;
  /** Protected regions found by selector (the app's band and bar), as well as any useProtectedRegion. */
  protect?: readonly { selector: string; edge?: PanelEdge }[];
  /** Where the panels are drawn (default document.body): a full-screen element, so they stay visible in fullscreen. */
  container?: HTMLElement | null;
  /** When even a folded panel will not fit: 'hide' (default) steps it aside until there is room; 'overlap' draws it
   *  anyway, marked data-crowded. Never overlapping is the rule; 'overlap' is for a host that handles it itself. */
  crowded?: 'hide' | 'overlap';
  /** Told which panels stepped aside (or none), each time that changes: "1 of your widgets stepped aside". */
  onCrowded?: (ids: string[]) => void;
  children?: ReactNode;
}

export function PanelLayer({ page, storageKey = 'maia.panels.v1', phoneMax = PHONE_MAX, label = 'Panels', cssVars = true, protect, container, crowded = 'hide', onCrowded, children }: PanelLayerProps) {
  const store = useMemo(() => panelStore(storageKey), [storageKey]);
  useSyncExternalStore(store.subscribe, store.get, store.get);
  const phone = usePhone(phoneMax);
  const [region, setRegion] = useState<PanelRect>(ZERO);
  const [defs, setDefs] = useState<Record<string, PanelDef>>({});
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const probe = useRef<HTMLDivElement>(null);
  const guards = useRef(new Map<HTMLElement, PanelEdge | undefined>());
  const heads = useRef(new Map<string, HTMLElement>()).current;
  const measureRef = useRef<() => void>(() => {});
  const ro = useRef<ResizeObserver | null>(null);
  const protectKey = (protect ?? []).map((x) => `${x.selector}|${x.edge ?? ''}`).join(',');

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    let raf = 0;
    const seen = new WeakSet<HTMLElement>();
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const vv = window.visualViewport;
        const view: PanelRect = vv ? { x: vv.offsetLeft, y: vv.offsetTop, w: vv.width, h: vv.height } : { x: 0, y: 0, w: innerWidth, h: innerHeight };
        const list: PanelGuard[] = [];
        // selectors are looked up on every measure (the elements come and go); new ones are watched for size changes
        for (const { selector, edge } of protect ?? []) for (const el of document.querySelectorAll<HTMLElement>(selector)) {
          if (!seen.has(el)) { seen.add(el); ro.current?.observe(el); }
          if (!shown(el)) continue;
          const r = toRect(el.getBoundingClientRect());
          list.push({ rect: r, edge: edge ?? guessEdge(r, innerWidth, innerHeight) });
        }
        for (const [el, edge] of guards.current) {
          if (!el.isConnected || !shown(el)) continue;
          const r = toRect(el.getBoundingClientRect());
          list.push({ rect: r, edge: edge ?? guessEdge(r, innerWidth, innerHeight) });
        }
        const next = safeRegion(view, readInsets(probe.current), list);
        setRegion((old) => (old.x === next.x && old.y === next.y && old.w === next.w && old.h === next.h ? old : next));
        if (cssVars) {
          const ins = regionInsets(next, innerWidth, innerHeight), h = document.documentElement.style;
          h.setProperty('--layer-top', `${ins.top}px`); h.setProperty('--layer-right', `${ins.right}px`);
          h.setProperty('--layer-bottom', `${ins.bottom}px`); h.setProperty('--layer-left', `${ins.left}px`);
          h.setProperty('--layer-kb', `${keyboardInset(innerHeight, vv)}px`);
        }
      });
    };
    measureRef.current = measure;
    ro.current = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    // a protected element that appears later (a bar mounted after a tap) is found by the next measure
    const mo = protect?.length && typeof MutationObserver === 'function' ? new MutationObserver(measure) : null;
    mo?.observe(document.body, { childList: true, subtree: true });
    for (const el of guards.current.keys()) ro.current?.observe(el);
    measure();
    const vv = window.visualViewport;
    addEventListener('resize', measure); addEventListener('orientationchange', measure); addEventListener('scroll', measure, { passive: true });
    vv?.addEventListener('resize', measure); vv?.addEventListener('scroll', measure);
    return () => {
      cancelAnimationFrame(raf); ro.current?.disconnect(); ro.current = null; mo?.disconnect();
      removeEventListener('resize', measure); removeEventListener('orientationchange', measure); removeEventListener('scroll', measure);
      vv?.removeEventListener('resize', measure); vv?.removeEventListener('scroll', measure);
      if (cssVars) for (const k of ['top', 'right', 'bottom', 'left', 'kb']) document.documentElement.style.removeProperty(`--layer-${k}`);
    };
  }, [cssVars, protectKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const guard = useCallback((el: HTMLElement, edge?: PanelEdge) => {
    guards.current.set(el, edge); ro.current?.observe(el); measureRef.current();
    return () => { guards.current.delete(el); ro.current?.unobserve(el); measureRef.current(); };
  }, []);
  const define = useCallback((id: string, def: PanelDef) => {
    setDefs((d) => ({ ...d, [id]: def }));
    return () => setDefs((d) => { const { [id]: _gone, ...rest } = d; return rest; });
  }, []);

  const known = useMemo(() => Object.keys(defs), [defs]);
  // on a phone, panels that opt out of the sheet (sheet={false}: a small widget) still float, the rest share the sheet
  const floating = useMemo(() => (phone ? known.filter((id) => defs[id]?.sheet === false) : known), [phone, known, defs]);
  const sheeted = useMemo(() => (phone ? known.filter((id) => defs[id]?.sheet !== false) : []), [phone, known, defs]);
  const p = store.page(page);
  const placed = useMemo(() => (region.w > 0 ? layoutPage(p, floating, region, Object.fromEntries(Object.entries(defs).map(([id, d]) => [id, { rect: d.rect, min: d.min, foldH: d.foldH }]))) : {}), [p, floating, region, defs]);
  const stepped = Object.values(placed).filter((o) => o.crowded).map((o) => o.id).sort();
  const steppedKey = stepped.join(',');
  const told = useRef<string | null>(null);
  useEffect(() => { if (told.current === steppedKey) return; told.current = steppedKey; onCrowded?.(steppedKey ? steppedKey.split(',') : []); }, [steppedKey, onCrowded]);
  const groups = phone ? openGroups(p, sheeted) : [];
  const sheetFront = phone ? (groups.length ? [...groups].pop()!.front : null) : null;
  const ctx: LayerCtx = { page, store, region, phone, placed, defs, known, define, guard, host, slot, sheetFront, crowdedMode: crowded, heads };

  return (
    <Ctx.Provider value={ctx}>
      {children}
      <div ref={probe} aria-hidden className="panel-layer-probe" />
      {typeof document !== 'undefined' && createPortal(
        <div className="panel-layer" ref={setHost} data-phone={phone || undefined}>
          {phone && sheetFront && (
            <PhoneSheet label={label} page={page} store={store} front={sheetFront} ids={groups.flatMap((g) => g.members)} defs={defs} detent={p.sheet} slotRef={setSlot} />
          )}
        </div>,
        container ?? document.body,
      )}
    </Ctx.Provider>
  );
}

/** On a phone: one bottom sheet, a tab per open panel; the front panel's body is portalled into it. */
function PhoneSheet({ label, page, store, front, ids, defs, detent, slotRef }: { label: string; page: string; store: PanelStore; front: string; ids: string[]; defs: Record<string, PanelDef>; detent: SheetDetent; slotRef: (el: HTMLElement | null) => void }) {
  return (
    <BottomSheet label={label} className="panel-sheet" detent={detent} onDetent={(d) => store.update(page, (p) => ({ ...p, sheet: d === 'hidden' ? 'peek' : d }))}
      peek={<Tabs ids={ids} front={front} defs={defs} onPick={(id) => store.update(page, (p) => openPanel({ ...p, sheet: p.sheet === 'peek' ? 'half' : p.sheet }, id))}
        onClose={(id) => store.update(page, (p) => closePanel(p, id))} />}>
      <div className="panel-sheet-body" ref={slotRef} />
    </BottomSheet>
  );
}

function Tabs({ ids, front, defs, onPick, onClose }: { ids: string[]; front: string; defs: Record<string, PanelDef>; onPick: (id: string) => void; onClose?: (id: string) => void }) {
  const key = (e: RKeyboardEvent) => {
    const i = ids.indexOf(front), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    const next = ids[(i + d + ids.length) % ids.length]!;
    onPick(next);
    requestAnimationFrame(() => (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(next)}"]`)?.focus());
  };
  return (
    <div className="panel-tabs" role="tablist" aria-label="Panels" onKeyDown={key}>
      {ids.map((id) => (
        <span key={id} className="panel-tab-wrap">
          <button type="button" role="tab" className="panel-tab" data-tab={id} aria-selected={id === front} tabIndex={id === front ? 0 : -1} onClick={() => onPick(id)}>{defs[id]?.title ?? id}</button>
          {onClose && id === front && <button type="button" className="panel-tab-close" aria-label={`Close ${defs[id]?.title ?? id}`} onClick={() => onClose(id)}><CloseIcon size={12} strokeWidth={2.1} /></button>}
        </span>
      ))}
    </div>
  );
}

/** Keep an element (a band, a bar, a dock) clear of every panel: nothing floats over it or beyond it on its edge. */
export function useProtectedRegion(ref: RefObject<HTMLElement | null>, edge?: PanelEdge) {
  const ctx = useContext(Ctx);
  const guard = ctx?.guard;
  useEffect(() => { const el = ref.current; if (!el || !guard) return; return guard(el, edge); }, [ref, guard, edge]);
}

/** The safe region (null outside a PanelLayer), for an app's own overlays. */
export function useSafeRegion(): PanelRect | null { return useContext(Ctx)?.region ?? null; }

/** Open, close and toggle panels from anywhere inside the layer. */
export function usePanels(): { open: (id: string, at?: { x: number; y: number }) => void; close: (id: string) => void; toggle: (id: string) => void; isOpen: (id: string) => boolean } {
  const ctx = useContext(Ctx);
  return useMemo(() => {
    const up = (f: (p: PanelPage) => PanelPage) => ctx?.store.update(ctx.page, f);
    const isOpen = (id: string) => !!ctx?.store.page(ctx.page).items[id]?.open;
    // open at a point (a control dropped where the pointer let go): floating there at its size; the newest gives way
    const size = (id: string) => ctx?.defs[id]?.rect ?? { w: 320, h: 240 };
    return { open: (id, at) => up((p) => openPanel(at ? detachTab(p, id, { x: at.x, y: at.y, w: size(id).w, h: size(id).h }) : p, id)), close: (id) => up((p) => closePanel(p, id)), toggle: (id) => up((p) => (isOpen(id) ? closePanel(p, id) : openPanel(p, id))), isOpen };
  }, [ctx]);
}

/* ---------- a panel ---------- */

export interface FloatPanelProps {
  id: string;
  title: string;
  /** Where it opens the first time (it then remembers). */
  defaultRect?: PanelRect;
  /** Open the first time it is seen on a page. */
  defaultOpen?: boolean;
  min?: { w: number; h: number };
  /** Where it may dock; float is always allowed. Default left, right and bottom. */
  docks?: readonly PanelSpot[];
  /** Show a close button (and Escape on the header closes it). Default true. */
  closable?: boolean;
  tools?: ReactNode;
  className?: string;
  /** On a phone, join the shared bottom sheet (default true). false: a small widget that stays floating. */
  sheet?: boolean;
  /** A slim 32 px header (44 px still to touch): for small widgets, a dial or a single control. */
  compact?: boolean;
  /** Called after the panel closes (its close button or Escape): "back to the dock". */
  onClose?: () => void;
  children: ReactNode;
  /** Fit the content: while it floats and nobody has resized it, the panel (or the stack it fronts) is as tall as its
   *  content, so it never scrolls when there is room. A resize keeps the person's size; a double-click on the resize
   *  corner goes back to fitting. */
  fit?: boolean;
}

const THRESHOLD = 6;
const COMPACT_H = 32;

export function FloatPanel({ id, title, defaultRect, defaultOpen = false, min = { w: 200, h: 120 }, docks = ['left', 'right', 'bottom'], closable = true, tools, className, sheet = true, compact = false, fit = false, onClose, children }: FloatPanelProps) {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('FloatPanel must be inside a PanelLayer');
  const { store, page, placed, region, phone, host, slot, sheetFront, heads, defs, known, crowdedMode } = ctx;
  const rect0 = defaultRect ?? { x: 24, y: 96, w: 320, h: 240 };
  const allowed = useMemo(() => ['float' as PanelSpot, ...docks], [docks.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const foldH = compact ? COMPACT_H : FOLDED_H;
  useEffect(() => ctx.define(id, { title, rect: rect0, min, docks: allowed, sheet, foldH }), [id, title, rect0.x, rect0.y, rect0.w, rect0.h, min.w, min.h, allowed, sheet, foldH]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (defaultOpen && !store.page(page).items[id]) store.update(page, (p) => openPanel(p, id)); }, [store, page, id, defaultOpen]);

  const p = store.page(page);
  const it = p.items[id];
  const g = groupOf(id, it);
  const groups = openGroups(p, known);
  const mine = groups.find((x) => x.group === g);
  const spot = placed[g];
  const titleId = useId();
  const frame = useRef<HTMLElement>(null);
  const head = useRef<HTMLElement>(null);
  const drag = useRef<{ kind: 'move' | 'size'; sx: number; sy: number; r: PanelRect; id: number; on: boolean; tab: boolean } | null>(null);
  const [adding, setAdding] = useState(false); // the + menu: which other panel to stack here
  const [live, setLiveState] = useState<{ rect: PanelRect; dock: PanelSpot; join?: string } | null>(null);
  // the drag as last set, read on release: a quick flick can let go before React has drawn its first move
  const liveNow = useRef<{ rect: PanelRect; dock: PanelSpot; join?: string } | null>(null);
  const setLive = (v: { rect: PanelRect; dock: PanelSpot; join?: string } | null) => { liveNow.current = v; setLiveState(v); };
  useEffect(() => { const h = head.current; if (!h || !mine || mine.front !== id) return; heads.set(g, h); return () => { if (heads.get(g) === h) heads.delete(g); }; });

  // Fit (the prop): watch the content's own height (not the body's, which stretches); syncFit, set further down, keeps
  // the stored height in step so the layer's spacing sees the real size. Hooks stay above the early returns.
  const inner = useRef<HTMLDivElement>(null);
  const syncFit = useRef<() => void>(() => {});
  useEffect(() => {
    const el = inner.current;
    if (!fit || !el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncFit.current());
    ro.observe(el); syncFit.current();
    return () => ro.disconnect();
  });
  // a window that loses focus mid-drag (a switch to another app) ends the drag where it is
  const dropDrag = useRef<() => void>(() => {});
  const handlers = useRef<{ move: (e: RPointerEvent<HTMLElement>) => void; end: (e: RPointerEvent<HTMLElement>) => void; cancel: () => void }>({ move: () => {}, end: () => {}, cancel: () => {} });
  useEffect(() => {
    const blur = () => dropDrag.current();
    window.addEventListener('blur', blur);
    return () => window.removeEventListener('blur', blur);
  }, []);
  if (!it?.open || !mine) return null;
  const front = mine.front === id;

  // On a phone the sheet holds the front panel: its body goes into the sheet's slot.
  if (phone && sheet) {
    return slot && sheetFront === id ? createPortal(<div className={['float-panel-body', className].filter(Boolean).join(' ')} role="tabpanel" aria-label={title}>{children}</div>, slot) : null;
  }
  if (!host || !spot || (spot.crowded && crowdedMode === 'hide')) return null;

  const up = (f: (p: PanelPage) => PanelPage) => store.update(page, f);
  const close = () => { up((q) => closePanel(q, id)); onClose?.(); };
  const others = Object.entries(placed).filter(([k]) => k !== g).map(([, o]) => o.rect);
  const rect = live?.rect ?? spot.rect;
  const dock = live ? live.dock : spot.dock;

  const down = (kind: 'move' | 'size') => (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    if (kind === 'move' && (e.target as HTMLElement).closest('button:not(.panel-tab), input, select, textarea, a, [role=slider]')) return;
    // a drag that starts on the front tab of a frame with several takes that panel out; anywhere else moves the frame
    const tab = kind === 'move' && mine.members.length > 1 && !!(e.target as HTMLElement).closest('.panel-tab[aria-selected="true"]');
    drag.current = { kind, sx: e.clientX, sy: e.clientY, r: spot.rect, id: e.pointerId, on: false, tab };
    // follow the press on the window too (no capture, so a click on a tab still lands): a quick flick can leave the
    // head before it has moved far enough to take the pointer, and its release can land anywhere
    const wm = (ev: globalThis.PointerEvent) => handlers.current.move(ev as unknown as RPointerEvent<HTMLElement>);
    const wu = (ev: globalThis.PointerEvent) => { off(); handlers.current.end(ev as unknown as RPointerEvent<HTMLElement>); };
    const wc = () => { off(); handlers.current.cancel(); };
    const off = () => { window.removeEventListener('pointermove', wm); window.removeEventListener('pointerup', wu); window.removeEventListener('pointercancel', wc); };
    window.addEventListener('pointermove', wm); window.addEventListener('pointerup', wu); window.addEventListener('pointercancel', wc);
    // a resize holds the pointer from the start, so its release is always seen, wherever it happens (a move waits for
    // its first few pixels, so a click on a tab still lands on the tab)
    if (kind === 'size') { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not an active pointer */ } }
  };
  const move = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // never resize or move on a pointer with no button held: the release went somewhere we didn't see, so end it here
    if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) { end(e); return; }
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.on) { if (Math.hypot(dx, dy) < THRESHOLD) return; d.on = true; try { (e.currentTarget as Element | null)?.setPointerCapture?.(e.pointerId); } catch { /* the window, or not an active pointer */ } }
    if (d.kind === 'size') {
      const m = defs[id]?.min ?? min;
      const r = spot.dock === 'left' ? { ...d.r, w: d.r.w + dx } : spot.dock === 'right' ? { ...d.r, x: d.r.x + dx, w: d.r.w - dx } : spot.dock === 'bottom' ? { ...d.r, y: d.r.y + dy, h: d.r.h - dy } : { ...d.r, w: Math.max(m.w, d.r.w + dx), h: Math.max(m.h, d.r.h + dy) };
      setLive({ rect: spot.dock === 'float' ? snapRect(clampRect(r, region, m), region, others) : r, dock: spot.dock });
      return;
    }
    // A move: free while dragging (no snapping mid-air), docking shown when the pointer reaches an edge.
    const base = spot.dock === 'float' ? d.r : { ...d.r, ...(defs[id]?.rect ? { w: defs[id]!.rect.w, h: defs[id]!.rect.h } : {}), x: e.clientX - 60, y: e.clientY - 20 };
    let join: string | undefined;
    for (const [hg, el] of heads) if (hg !== g) { const r = el.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) join = hg; }
    const to = join ? 'float' : panelDockAt(e.clientX, e.clientY, region, allowed);
    const r = to === 'float' ? clampRect({ ...base, x: base.x + (spot.dock === 'float' ? dx : 0), y: base.y + (spot.dock === 'float' ? dy : 0) }, region, defs[id]?.min ?? min) : dockRect(to, to === 'bottom' ? 260 : 320, region);
    setLive({ rect: r, dock: to, join });
  };
  const end = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current; drag.current = null;
    const l = liveNow.current;
    if (!d || d.id !== e.pointerId || !d.on || !l) { setLive(null); return; }
    setLive(null);
    const all = (q: PanelPage, patch: Partial<PanelItem>) => mine.members.reduce((acc, m) => setItem(acc, m, patch), q);
    if (d.kind === 'size') {
      up((p) => all(p, spot.dock === 'float' ? { rect: l.rect, sized: true } : { size: spot.dock === 'bottom' ? l.rect.h : l.rect.w }));
      return;
    }
    if (l.join) { const target = [...groups].find((x) => x.group === l.join)?.front; if (target) up((p) => joinTabs(p, id, target)); return; }
    const snapped = l.dock === 'float' ? snapRect(l.rect, region, others) : l.rect;
    if (d.tab) { up((p) => { const n = detachTab(p, id, snapped); return l.dock === 'float' ? n : setItem(n, id, { dock: l.dock }); }); return; }
    up((p) => touch(all(p, l.dock === 'float' ? { dock: 'float', rect: snapped } : { dock: l.dock }), id));
  };
  const cancel = () => { drag.current = null; setLive(null); };
  dropDrag.current = () => { if (drag.current) cancel(); };
  handlers.current = { move, end, cancel };
  // losing the pointer (another element took it, the window lost focus) ends a drag where it is
  const lost = (e: RPointerEvent<HTMLElement>) => { if (drag.current?.on && drag.current.id === e.pointerId) end(e); else if (drag.current?.id === e.pointerId) cancel(); };
  const raise = () => { if (p.order[p.order.length - 1] !== id) up((q) => touch(q, id)); };
  const key = (e: RKeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Escape' && closable) { e.preventDefault(); close(); return; }
    if (spot.dock !== 'float') return;
    const n = keyNudge(spot.rect, e.key, e.shiftKey, e.altKey);
    if (!n) return;
    e.preventDefault();
    up((q) => mine.members.reduce((acc, m) => setItem(acc, m, { rect: clampRect(n, region, defs[id]?.min ?? min) }), q));
  };
  // Fit: measure the content (its own height, not the body's, which stretches) and keep the stored height in step,
  // so the layer's spacing sees the real size. Only while it floats, isn't being dragged and nobody resized it.
  const fitting = fit && front && spot.dock === 'float' && !it?.sized;
  syncFit.current = () => {
    const el = inner.current, sec = frame.current;
    if (!fitting || !el || !sec || drag.current) return;
    const body = el.parentElement as HTMLElement, cs = getComputedStyle(body);
    const chrome = sec.offsetHeight - body.offsetHeight; // the head, the borders
    const want = Math.ceil(el.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + chrome);
    const m = defs[id]?.min ?? min, r = spot.rect;
    const h = Math.max(m.h, Math.min(want, region.h - 16));
    if (Math.abs(h - r.h) > 1) up((q) => mine.members.reduce((acc, k) => setItem(acc, k, { rect: clampRect({ ...r, h }, region, m) }), q));
  };
  const unfit = () => { if (fit) up((q) => mine.members.reduce((acc, k) => setItem(acc, k, { sized: false }), q)); };
  // the other open panels (or stacks) on this page, any of which the + can stack into this one
  const stackable = groups.filter((x) => x.group !== g && defs[x.front]);
  const folded = !live && spot.folded;
  const rank = groups.findIndex((x) => x.group === g);

  return createPortal(
    <section ref={frame} className={['float-panel', className].filter(Boolean).join(' ')} role="dialog" aria-modal="false" aria-labelledby={titleId}
      data-float-panel={id} data-compact={compact || undefined} data-dock={dock} data-dragging={live ? '' : undefined} data-fit={fitting || undefined} data-folded={folded || undefined} data-crowded={spot.crowded || undefined} data-join={live?.join ? '' : undefined}
      hidden={!front || undefined} onPointerDownCapture={raise}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: folded ? foldH : rect.h, zIndex: dock === 'float' ? 71 + Math.max(0, rank) : 70 }}>
      <header ref={head} className="float-panel-head" tabIndex={0} aria-label={`${title}: move with the arrow keys, resize with Alt and the arrow keys`}
        onPointerDown={down('move')} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={lost} onKeyDown={key}>
        <span id={titleId} className="float-panel-title">{title}</span>
        {mine.members.length > 1 && <Tabs ids={mine.members} front={id} defs={defs} onPick={(t) => up((q) => openPanel(q, t))} />}
        <span className="float-panel-tools">
          {tools}
          {stackable.length > 0 && (
            <span className="panel-add">
              <button type="button" className="float-panel-close panel-add-button" aria-label={`Stack another panel with ${title}`} aria-haspopup="menu" aria-expanded={adding}
                onClick={() => setAdding(!adding)}><PlusIcon size={compact ? 13 : 15} strokeWidth={2.1} /></button>
              {adding && (
                <span className="panel-add-menu" role="menu" aria-label="Stack a panel here"
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setAdding(false); } }}
                  onBlur={(e) => { if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node | null)) setAdding(false); }}>
                  {stackable.map((o) => (
                    <button key={o.front} type="button" role="menuitem" className="panel-add-item"
                      onClick={() => { setAdding(false); up((q) => stackInto(q, o.front, id)); }}>{o.members.map((m) => defs[m]?.title ?? m).join(' · ')}</button>
                  ))}
                </span>
              )}
            </span>
          )}
          {closable && <button type="button" className="float-panel-close" aria-label={`Close ${title}`} onClick={close}><CloseIcon size={compact ? 13 : 16} strokeWidth={2.1} /></button>}
        </span>
      </header>
      <div className="float-panel-body" hidden={folded || undefined}>{fit ? <div ref={inner} className="float-panel-fit">{children}</div> : children}</div>
      {!folded && <span className="float-panel-grip" data-dock={dock} aria-hidden onPointerDown={down('size')} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={lost} onDoubleClick={unfit} />}
    </section>,
    host,
  );
}
