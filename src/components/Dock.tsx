// DockDeck and DockWindow: many floating tool panels at once, out of the way but easy to get to. New in maia-ui (not in
// merope), on DockPanel (Command.tsx), in the style of merope's panels @ snapshot/flow-engine (df1621e).
//
// - Each DockWindow docks to an edge or a corner, or floats; drag its header to move it (dropping near an edge or a
//   corner docks it there). It folds to a one-line strip and closes.
// - Two or more windows on the same edge or corner share a zone: stacked one under the other, or as tabs (one in front).
// - Idle fade: when the pointer has been away for a while the panels fade back; one move returns them (the pointer
//   near a panel or the edge it sits on, any key that DockDeck owns, or a tap on the corner peek button on a phone).
// - Show or hide every panel at once (H by default) and a clean view (Shift+H) that hides the peek button too.
// - The layout (open, side, fold, position, zone mode and front tab) is remembered per page and per machine
//   (localStorage), with the last layout used anywhere as the fallback for a page that has none yet.
//
//   <DockDeck page={path} storageKey="app.dock.v1">
//     ...the app...
//     <DockWindow id="capture" title="Capture" strip={<.../>} defaultSide="bottom-right">...</DockWindow>
//   </DockDeck>
//   dockDeck('app.dock.v1').toggle('capture')   // from a header button, a command palette, a phone menu
//
// Motion: a window pops open (from 0.85 with a little overshoot, about 180 ms) and dissolves when closed (it blurs
// away while particles in the deck's `dissolveColors` drift up from it, about 400 ms). Fold and the idle fade stay
// subtle. Performance mode and Reduce Motion: a plain fade for opening and closing, no particles, nothing flashes.
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { chordMatches } from '../keys';
import { DockPanel, type DockSide, type DockState } from './Command';

/* ---------- layout (pure, tested) ---------- */

export interface DockItemLayout { open: boolean; side: DockSide; state: DockState; at?: { x: number; y: number } }
export interface DockZoneLayout { mode: 'stack' | 'tabs'; front?: string }
export interface DockPageLayout { items: Record<string, DockItemLayout>; zones: Partial<Record<DockSide, DockZoneLayout>> }
export interface DockDeckState {
  /** Every panel hidden (H); the peek button stays. */
  hidden: boolean;
  /** Clean view: panels and the peek button hidden. */
  clean: boolean;
  /** '*' is the last layout used anywhere. */
  pages: Record<string, DockPageLayout>;
}

export const DOCK_SIDES: readonly DockSide[] = ['left', 'right', 'bottom', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'panel', 'floating'];
const ANY = '*';
const emptyPage = (): DockPageLayout => ({ items: {}, zones: {} });
export const emptyDeck = (): DockDeckState => ({ hidden: false, clean: false, pages: {} });

const isSide = (v: unknown): v is DockSide => DOCK_SIDES.includes(v as DockSide);
const isState = (v: unknown): v is DockState => v === 'tab' || v === 'open' || v === 'full';
const ID = /^[\w:.\-/]{1,80}$/;

/** Read a saved deck defensively: anything unknown falls back to the defaults. */
export function readDeck(raw: unknown): DockDeckState {
  const d = emptyDeck();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  d.hidden = r.hidden === true;
  d.clean = r.clean === true;
  const pages = r.pages && typeof r.pages === 'object' ? (r.pages as Record<string, unknown>) : {};
  for (const [page, pv] of Object.entries(pages).slice(0, 200)) {
    if (!pv || typeof pv !== 'object') continue;
    const out = emptyPage();
    const items = (pv as { items?: Record<string, unknown> }).items ?? {};
    for (const [id, iv] of Object.entries(items)) {
      if (!ID.test(id) || !iv || typeof iv !== 'object') continue;
      const it = iv as Record<string, unknown>;
      const at = it.at as { x?: unknown; y?: unknown } | undefined;
      out.items[id] = {
        open: it.open === true,
        side: isSide(it.side) ? it.side : 'floating',
        state: isState(it.state) ? it.state : 'open',
        ...(at && Number.isFinite(at.x) && Number.isFinite(at.y) ? { at: { x: Number(at.x), y: Number(at.y) } } : {}),
      };
    }
    const zones = (pv as { zones?: Record<string, unknown> }).zones ?? {};
    for (const [side, zv] of Object.entries(zones)) {
      if (!isSide(side) || !zv || typeof zv !== 'object') continue;
      const z = zv as Record<string, unknown>;
      out.zones[side] = { mode: z.mode === 'tabs' ? 'tabs' : 'stack', ...(typeof z.front === 'string' && ID.test(z.front) ? { front: z.front } : {}) };
    }
    d.pages[page] = out;
  }
  return d;
}

/** The page's layout: its own, else the last one used anywhere. */
export function pageLayout(s: DockDeckState, page: string): DockPageLayout {
  return s.pages[page] ?? s.pages[ANY] ?? emptyPage();
}

/** One window's layout on a page, with its defaults. */
export function itemLayout(s: DockDeckState, page: string, id: string, def: Partial<DockItemLayout> = {}): DockItemLayout {
  const it = pageLayout(s, page).items[id];
  return it ? { ...it } : { open: false, side: 'bottom-right', state: 'open', ...def };
}

/** Change a window's layout on a page (and the '*' fallback, so a new page starts from the latest layout). */
export function setItem(s: DockDeckState, page: string, id: string, p: Partial<DockItemLayout>, def: Partial<DockItemLayout> = {}): DockDeckState {
  const base = pageLayout(s, page);
  const next: DockPageLayout = { items: { ...base.items, [id]: { ...itemLayout(s, page, id, def), ...p } }, zones: { ...base.zones } };
  // a window that docks somewhere new goes to the front of that zone
  if (p.side && p.side !== 'floating') next.zones[p.side] = { mode: next.zones[p.side]?.mode ?? 'stack', front: id };
  if (p.open && next.items[id]!.side !== 'floating') { const z = next.items[id]!.side; next.zones[z] = { mode: next.zones[z]?.mode ?? 'stack', front: id }; }
  return { ...s, hidden: p.open ? false : s.hidden, clean: p.open ? false : s.clean, pages: { ...s.pages, [page]: next, [ANY]: next } };
}

export function setZone(s: DockDeckState, page: string, side: DockSide, z: Partial<DockZoneLayout>): DockDeckState {
  const base = pageLayout(s, page);
  const next: DockPageLayout = { items: { ...base.items }, zones: { ...base.zones, [side]: { mode: 'stack', ...base.zones[side], ...z } } };
  return { ...s, pages: { ...s.pages, [page]: next, [ANY]: next } };
}

/** The open windows docked on a side, in the order given (mount order). */
export function zoneMembers(layout: DockPageLayout, side: DockSide, order: readonly string[]): string[] {
  return order.filter((id) => { const it = layout.items[id]; return !!it && it.open && it.side === side; });
}

/** Which member is in front of a tabbed zone. */
export function zoneFront(layout: DockPageLayout, side: DockSide, members: readonly string[]): string | undefined {
  const f = layout.zones[side]?.front;
  return f && members.includes(f) ? f : members[0];
}

/** When the panels should fade: no pointer near them, no focus inside, nothing dragged, for `idleMs`. */
export function isIdle(now: number, lastActive: number, idleMs: number, engaged: boolean): boolean {
  return idleMs > 0 && !engaged && now - lastActive >= idleMs;
}

/** Is the pointer near a rectangle (one move returns a faded panel)? */
export function nearRect(x: number, y: number, r: { left: number; top: number; right: number; bottom: number }, pad = 48): boolean {
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

/** The room pages keep free for the deck, in px: `bottom` is how far the zones at the bottom edge (bottom, bottom-left,
 *  bottom-right) reach up from the bottom of the view, `right` how far a right-edge zone reaches in. A rect of zero
 *  size (an empty zone) counts for nothing. DockDeck writes them to --dock-reserve and --dock-reserve-right on <html>;
 *  a page uses them as padding on its scroll container so the last of its content can scroll clear of the pops. */
export function dockReserve(zones: readonly { side: DockSide; rect: { left: number; top: number; width: number; height: number } }[], vw: number, vh: number, gap = 8): { bottom: number; right: number } {
  let bottom = 0, right = 0;
  for (const { side, rect } of zones) {
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (side === 'bottom' || side === 'bottom-left' || side === 'bottom-right') bottom = Math.max(bottom, vh - rect.top + gap);
    else if (side === 'right') right = Math.max(right, vw - rect.left + gap);
  }
  return { bottom: Math.max(0, Math.round(bottom)), right: Math.max(0, Math.round(right)) };
}

/* ---------- the store, one per key per page load ---------- */

export interface DockDeckStore {
  get(): DockDeckState;
  subscribe(f: () => void): () => void;
  /** The page the deck is showing (DockDeck sets it). */
  page(): string;
  setPage(page: string): void;
  item(id: string, def?: Partial<DockItemLayout>): DockItemLayout;
  set(id: string, p: Partial<DockItemLayout>, def?: Partial<DockItemLayout>): void;
  zone(side: DockSide, z: Partial<DockZoneLayout>): void;
  open(id: string): void;
  close(id: string): void;
  toggle(id: string): void;
  /** Strip or panel (opens it first when closed). */
  fold(id: string): void;
  toggleAll(): void;
  toggleClean(): void;
  /** Wake faded panels (the deck listens). */
  wake(): void;
  onWake(f: () => void): () => void;
}

type Stores = Map<string, DockDeckStore>;
const G = globalThis as { __maiaDockDecks?: Stores };

/** The deck store under a storage key (one per page load, shared by every caller). */
export function dockDeck(key = 'maia.dock.v1', storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): DockDeckStore {
  const all = (G.__maiaDockDecks ??= new Map());
  const had = all.get(key);
  if (had) return had;
  let v: DockDeckState = (() => { try { return readDeck(JSON.parse(storage?.getItem(key) ?? 'null')); } catch { return emptyDeck(); } })();
  let page = ANY;
  const defs = new Map<string, Partial<DockItemLayout>>();
  const subs = new Set<() => void>();
  const wakes = new Set<() => void>();
  const put = (n: DockDeckState) => {
    v = n;
    try { storage?.setItem(key, JSON.stringify(v)); } catch { /* storage refused: memory only */ }
    for (const f of subs) f();
  };
  const store: DockDeckStore = {
    get: () => v,
    subscribe(f) { subs.add(f); return () => { subs.delete(f); }; },
    page: () => page,
    setPage(p) { if (p !== page) { page = p; for (const f of subs) f(); } },
    item(id, def) { if (def) defs.set(id, def); return itemLayout(v, page, id, def ?? defs.get(id)); },
    set(id, p, def) { if (def) defs.set(id, def); put(setItem(v, page, id, p, def ?? defs.get(id))); },
    zone(side, z) { put(setZone(v, page, side, z)); },
    open(id) { store.set(id, { open: true, state: store.item(id).state === 'tab' ? 'tab' : store.item(id).state }); store.wake(); },
    close(id) { store.set(id, { open: false }); },
    toggle(id) { const it = store.item(id); if (it.open && !v.hidden && !v.clean) store.close(id); else { put({ ...v, hidden: false, clean: false }); store.open(id); } },
    fold(id) { const it = store.item(id); store.set(id, it.open ? { state: it.state === 'tab' ? 'open' : 'tab' } : { open: true, state: 'tab' }); store.wake(); },
    toggleAll() { put({ ...v, hidden: !(v.hidden || v.clean), clean: false }); store.wake(); },
    toggleClean() { put({ ...v, clean: !v.clean, hidden: false }); store.wake(); },
    wake() { for (const f of wakes) f(); },
    onWake(f) { wakes.add(f); return () => { wakes.delete(f); }; },
  };
  all.set(key, store);
  return store;
}

/* ---------- motion ---------- */

export const POP_MS = 180;
export const DISSOLVE_MS = 400;

/** Plain fades only: Reduce Motion (the OS or maia-ui comfort) or Performance mode. */
export function calmMotion(): boolean {
  if (typeof document === 'undefined') return true;
  const h = document.documentElement;
  const m = h.getAttribute('data-motion');
  if (m === 'reduce') return true;
  const perf = h.getAttribute('data-performance') ?? h.getAttribute('data-perf');
  if (perf === 'on' || perf === 'true') return true;
  return m !== 'full' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface Mote { x: number; y: number; vx: number; vy: number; r: number; delay: number; c: number }

/** The particles a closing panel breaks into: spread over its rect, a left-to-right sweep of delays, drifting up.
 *  `rand` is injectable for tests. At most `max`. */
export function dissolveMotes(rect: { left: number; top: number; width: number; height: number }, colours: number, rand: () => number = Math.random, max = 520): Mote[] {
  const area = Math.max(0, rect.width * rect.height);
  const n = Math.min(max, Math.max(12, Math.round(area / 140)));
  const out: Mote[] = [];
  for (let i = 0; i < n; i++) {
    const fx = rand(), fy = rand();
    out.push({
      x: rect.left + fx * rect.width, y: rect.top + fy * rect.height,
      vx: (rand() - 0.5) * 0.06, vy: -(0.02 + rand() * 0.07),
      r: 0.8 + rand() * 1.8, delay: fx * 0.35 * DISSOLVE_MS + rand() * 40, c: Math.floor(rand() * Math.max(1, colours)),
    });
  }
  return out;
}

/** Run the dissolve over a rect on a throwaway canvas (removed when done). Colours are CSS colours or var(--x),
 *  resolved against `from`. */
function runDissolve(rect: DOMRect, colours: readonly string[], from: Element): void {
  if (typeof document === 'undefined' || rect.width < 2 || rect.height < 2) return;
  const css = getComputedStyle(from);
  const cols = colours.map((c) => { const m = /^var\((--[\w-]+)\)$/.exec(c.trim()); return (m ? css.getPropertyValue(m[1]!).trim() : c) || '#ffffff'; });
  const pad = 40, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  const w = rect.width + pad * 2, h = rect.height + pad * 3;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  Object.assign(cv.style, { position: 'fixed', left: `${rect.left - pad}px`, top: `${rect.top - pad * 2}px`, width: `${w}px`, height: `${h}px`, pointerEvents: 'none', zIndex: '90' });
  cv.className = 'dock-dissolve';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  if (!g) { cv.remove(); return; }
  const motes = dissolveMotes({ left: pad, top: pad * 2, width: rect.width, height: rect.height }, cols.length);
  const t0 = performance.now();
  const frame = (now: number) => {
    const t = now - t0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    let live = false;
    for (const m of motes) {
      const life = (t - m.delay) / (DISSOLVE_MS * 0.75);
      if (life < 0) { live = true; continue; }
      if (life >= 1) continue;
      live = true;
      const a = life < 0.15 ? life / 0.15 : 1 - (life - 0.15) / 0.85; // fade in, then out: never a flash
      const dt = t - m.delay;
      g.globalAlpha = Math.max(0, a) * 0.85;
      g.fillStyle = cols[m.c]!;
      g.shadowColor = cols[m.c]!;
      g.shadowBlur = 2 + life * 6;
      g.beginPath();
      g.arc(m.x + m.vx * dt, m.y + m.vy * dt, m.r * (1 + life * 1.5), 0, Math.PI * 2);
      g.fill();
    }
    if (live && t < DISSOLVE_MS * 1.6) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

/* ---------- React ---------- */

interface DeckCtx {
  store: DockDeckStore;
  colours: readonly string[];
  zones: Partial<Record<DockSide, HTMLElement | null>>;
  order: string[];
  register(id: string): () => void;
  hostPanel(el: HTMLElement | null): void;
  /** The deck has a library (a SidePanel with a PanelDock): the 'panel' side exists. */
  panel: boolean;
}
const Ctx = createContext<DeckCtx | null>(null);

export interface DockDeckProps {
  /** The page key the layout is remembered under (a route). */
  page: string;
  storageKey?: string;
  /** Fade the panels after this long away (ms); 0 never fades. Default 6000. */
  idleMs?: number;
  /** Keys DockDeck listens for itself; pass null where the app's own shortcut registry runs them. */
  keys?: { all?: string | null; clean?: string | null } | null;
  /** The corner peek button's words (a phone's way back when panels are faded or hidden). */
  peekLabel?: string;
  /** Particle colours for the closing dissolve (CSS colours or var(--x)); default the ink colour. */
  dissolveColors?: readonly string[];
  /** A way to the app's library of panels (a SidePanel of launchers): a ☰ button in each zone's bar opens it, and the
   *  stack-or-tabs button then shows ⧉ / ▤ so the two never look alike. */
  library?: { label: string; onOpen: () => void };
  children?: ReactNode;
}

const ZONE_SIDES = DOCK_SIDES.filter((s) => s !== 'floating' && s !== 'panel');

/** The deck: zones for each edge and corner, the idle fade, the show-all and clean keys, and the peek button. */
const INK: readonly string[] = ['var(--ink)'];
export function DockDeck({ page, storageKey = 'maia.dock.v1', idleMs = 6000, keys = { all: 'h', clean: 'Shift+h' }, peekLabel = 'Panels', dissolveColors = INK, library, children }: DockDeckProps) {
  const store = useMemo(() => dockDeck(storageKey), [storageKey]);
  useEffect(() => { store.setPage(page); }, [store, page]);
  const s = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [zones, setZones] = useState<Partial<Record<DockSide, HTMLElement | null>>>({});
  const [order, setOrder] = useState<string[]>([]);
  const register = useCallback((id: string) => { setOrder((o) => (o.includes(id) ? o : [...o, id])); return () => setOrder((o) => o.filter((x) => x !== id)); }, []);
  const [idle, setIdle] = useState(false);
  const last = useRef(Date.now());
  const root = useRef<HTMLDivElement>(null);

  // idle fade and the one-move return
  useEffect(() => {
    const wake = () => { last.current = Date.now(); setIdle(false); };
    const off = store.onWake(wake);
    if (typeof window === 'undefined') return off;
    const engaged = () => !!root.current && (root.current.matches(':focus-within') || !!root.current.querySelector('[data-dragging]'));
    const move = (e: PointerEvent) => {
      const panels = root.current?.querySelectorAll<HTMLElement>('.dock-panel') ?? [];
      for (const p of panels) if (nearRect(e.clientX, e.clientY, p.getBoundingClientRect())) { wake(); return; }
    };
    const t = idleMs > 0 ? setInterval(() => { if (isIdle(Date.now(), last.current, idleMs, engaged())) setIdle(true); }, 500) : 0;
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', move, { passive: true });
    return () => { off(); if (t) clearInterval(t); removeEventListener('pointermove', move); removeEventListener('pointerdown', move); };
  }, [store, idleMs]);

  // the deck's own keys (skipped while typing)
  useEffect(() => {
    if (!keys || typeof window === 'undefined') return;
    const k = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea, [contenteditable]')) return;
      if (keys.clean && chordMatches(e, keys.clean)) { e.preventDefault(); store.toggleClean(); }
      else if (keys.all && chordMatches(e, keys.all)) { e.preventDefault(); store.toggleAll(); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [store, keys?.all, keys?.clean]); // eslint-disable-line react-hooks/exhaustive-deps

  // the room pages keep free for the pops (--dock-reserve, --dock-reserve-right on <html>), kept live as zones change
  // size; nothing reserved while every panel is hidden or in clean view
  const off = s.hidden || s.clean;
  useEffect(() => {
    const el = root.current, html = typeof document === 'undefined' ? null : document.documentElement;
    if (!el || !html) return;
    const measure = () => {
      const r = off ? { bottom: 0, right: 0 } : dockReserve([...el.querySelectorAll<HTMLElement>('.dock-zone')].map((z) => ({ side: z.dataset.side as DockSide, rect: z.getBoundingClientRect() })), innerWidth, innerHeight);
      html.style.setProperty('--dock-reserve', `${r.bottom}px`);
      html.style.setProperty('--dock-reserve-right', `${r.right}px`);
    };
    measure();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    for (const z of el.querySelectorAll('.dock-zone, .dock-zone-body')) ro?.observe(z);
    addEventListener('resize', measure);
    return () => { ro?.disconnect(); removeEventListener('resize', measure); html.style.removeProperty('--dock-reserve'); html.style.removeProperty('--dock-reserve-right'); };
  }, [off]);

  const layout = pageLayout(s, page);
  // One stable ref callback per zone. An inline callback is called again (with null, then the element) on every
  // render of the deck, which emptied the zone for a moment and remounted every window in it, losing the state of
  // whatever it held whenever the page around the deck re-rendered.
  const zoneRefs = useMemo(() => Object.fromEntries([...ZONE_SIDES, 'floating' as const].map((side) => [side, (el: HTMLDivElement | null) => {
    setZones((z) => (z[side] === el ? z : { ...z, [side]: el }));
  }])) as Record<(typeof ZONE_SIDES)[number] | 'floating', (el: HTMLDivElement | null) => void>, []);
  const anyOpen = order.some((id) => layout.items[id]?.open);
  const hostPanel = useCallback((el: HTMLElement | null) => setZones((z) => (z.panel === el ? z : { ...z, panel: el })), []);
  const ctx = useMemo<DeckCtx>(() => ({ store, colours: dissolveColors, zones, order, register, hostPanel, panel: !!library }), [store, dissolveColors, zones, order, register, hostPanel, library]);
  return (
    <Ctx.Provider value={ctx}>
      {children}
      <div ref={root} className="dock-deck" data-idle={idle && !s.hidden && !s.clean ? '' : undefined}
        data-hidden={s.hidden ? '' : undefined} data-clean={s.clean ? '' : undefined}>
        {ZONE_SIDES.map((side) => {
          const members = zoneMembers(layout, side, order);
          const mode = layout.zones[side]?.mode ?? 'stack';
          const front = zoneFront(layout, side, members);
          return (
            <div key={side} className="dock-zone" data-side={side} data-mode={mode} data-count={members.length || undefined}>
              {members.length > 1 && <ZoneBar side={side} mode={mode} front={front} members={members} library={library} />}
              <div className="dock-zone-body" ref={zoneRefs[side]} />
            </div>
          );
        })}
        <div className="dock-float" ref={zoneRefs.floating} />
        {anyOpen && !s.clean && (s.hidden || idle) && (
          <button type="button" className="dock-peek outline-pill" onClick={() => { if (s.hidden) store.toggleAll(); else store.wake(); }}
            aria-label={s.hidden ? `Show ${peekLabel.toLowerCase()}` : `Bring back ${peekLabel.toLowerCase()}`}>{peekLabel}</button>
        )}
      </div>
    </Ctx.Provider>
  );
}

// titles for zone tabs, set by each window (plain text)
const titles = new Map<string, string>();

/** The bar over a zone with two or more windows: tabs (in tabs mode), the stack-or-tabs switch and the library button. */
function ZoneBar({ side, mode, front, members, library }: { side: DockSide; mode: 'stack' | 'tabs'; front?: string; members: readonly string[]; library?: { label: string; onOpen: () => void } }) {
  const store = useContext(Ctx)!.store;
  return (
    <div className="dock-zone-bar">
      {mode === 'tabs' && (
        <div role="tablist" aria-label={`Panels docked ${side.replace('-', ' ')}`} className="dock-zone-tabs">
          {members.map((id) => (
            <button key={id} type="button" role="tab" aria-selected={id === front} className="dock-zone-tab"
              onClick={() => store.zone(side, { front: id })}>{titles.get(id) ?? id}</button>
          ))}
        </div>
      )}
      <button type="button" className="dock-btn dock-zone-mode" onClick={() => store.zone(side, { mode: mode === 'tabs' ? 'stack' : 'tabs' })}
        aria-label={mode === 'tabs' ? 'Stack these panels' : 'Show these panels as tabs'} title={mode === 'tabs' ? 'Stack' : 'Tabs'}>{mode === 'tabs' ? (library ? '▤' : '☰') : '⧉'}</button>
      {library && <button type="button" className="dock-btn dock-zone-mode dock-zone-library" onClick={library.onOpen} aria-label={library.label} title={library.label}>☰</button>}
    </div>
  );
}

/** Where windows docked to the 'panel' side go: put it inside a SidePanel's body (or any container). Windows there
 *  stack (or show as tabs); with no host mounted (the panel closed) they are simply not shown, and come back with it. */
export function PanelDock({ className }: { className?: string }) {
  const ctx = useContext(Ctx);
  const s = useSyncExternalStore(ctx?.store.subscribe ?? (() => () => {}), ctx?.store.get ?? (() => null), ctx?.store.get ?? (() => null));
  const host = ctx?.hostPanel;
  const ref = useCallback((el: HTMLDivElement | null) => host?.(el), [host]);
  if (!ctx || !s) return null;
  const layout = pageLayout(s, ctx.store.page());
  const members = zoneMembers(layout, 'panel', ctx.order);
  const mode = layout.zones.panel?.mode ?? 'stack';
  return (
    <div className={['dock-panel-host', className].filter(Boolean).join(' ')} data-side="panel" data-mode={mode} data-count={members.length || undefined}>
      {members.length > 1 && <ZoneBar side="panel" mode={mode} front={zoneFront(layout, 'panel', members)} members={members} />}
      <div className="dock-zone-body" ref={ref} />
    </div>
  );
}


export interface DockWindowProps {
  id: string;
  /** Header title; plain text is also the zone tab's name. */
  title: ReactNode;
  /** Text on a tab when the title is not text. */
  tabTitle?: string;
  /** The one-line strip shown when folded (controls are fine: a Capture button, a level, a time). */
  strip?: ReactNode;
  tabLabel?: ReactNode;
  tools?: ReactNode;
  defaultSide?: DockSide;
  defaultState?: DockState;
  sides?: readonly DockSide[];
  accents?: readonly string[];
  className?: string;
  children: ReactNode;
}

/** One panel in a DockDeck. Shown while open (dockDeck(key).open(id) / toggle(id)); docks into the deck's zones.
 *  Outside a DockDeck it renders nothing. */
export function DockWindow({ id, title, tabTitle, strip, tabLabel, tools, defaultSide = 'bottom-right', defaultState = 'open', sides, accents, className, children }: DockWindowProps) {
  const ctx = useContext(Ctx);
  // Without a DockDeck around it a window renders nothing (safe to mount before the app adds its deck).
  return ctx ? <DockWindowIn ctx={ctx} {...{ id, title, tabTitle, strip, tabLabel, tools, defaultSide, defaultState, sides, accents, className, children }} /> : null;
}

function DockWindowIn({ ctx, id, title, tabTitle, strip, tabLabel, tools, defaultSide = 'bottom-right', defaultState = 'open', sides: sidesIn, accents, className, children }: DockWindowProps & { ctx: DeckCtx }) {
  const { store, zones, order, register, colours } = ctx;
  // the side panel is offered in the dock menu only where a PanelDock is mounted
  const sides = sidesIn ?? (ctx.panel ? DOCK_SIDES : DOCK_SIDES.filter((x) => x !== 'panel'));
  const el = useRef<HTMLElement | null>(null);
  const [motion, setMotion] = useState<'opening' | 'closing' | undefined>(undefined);
  const wasShown = useRef(false);
  const lastRect = useRef<DOMRect | null>(null);
  const def = useMemo(() => ({ side: defaultSide, state: defaultState }), [defaultSide, defaultState]);
  const s = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => register(id), [register, id]);
  // the store learns the window's default side and state, so opening it from a launcher (store.open) docks it where the window says
  useEffect(() => { store.item(id, def); }, [store, id, def]);
  const name = tabTitle ?? (typeof title === 'string' ? title : id);
  titles.set(id, name);
  const it = itemLayout(s, store.page(), id, def);
  const shown = it.open && !s.hidden && !s.clean;
  // pop on open; dissolve when closed with × or toggled off (show-all and clean view just go)
  useEffect(() => {
    if (shown && !wasShown.current) { wasShown.current = true; setMotion('opening'); const t = setTimeout(() => setMotion(undefined), POP_MS + 40); return () => clearTimeout(t); }
    if (!shown && wasShown.current) {
      wasShown.current = false;
      if (s.hidden || s.clean || !el.current) { setMotion(undefined); return; }
      const calm = calmMotion();
      if (!calm && lastRect.current) runDissolve(lastRect.current, colours, el.current);
      setMotion('closing');
      const t = setTimeout(() => setMotion(undefined), calm ? 200 : DISSOLVE_MS);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  // where it is now, so a close can dissolve from there
  useEffect(() => { if (shown && el.current) lastRect.current = el.current.getBoundingClientRect(); });
  const closing = !shown && (motion === 'closing' || (wasShown.current && !s.hidden && !s.clean));
  if (!shown && !closing) return null;
  const layout = pageLayout(s, store.page());
  // a window docked to a side panel that this deck does not have (no `library`) docks to the right edge instead
  const zone = it.side === 'floating' ? 'floating' : it.side === 'panel' && !ctx.panel ? 'right' : it.side;
  const target = zones[zone];
  if (!target) return null;
  const members = zone === 'floating' ? [id] : zoneMembers(layout, zone, order);
  const tabbed = zone !== 'floating' && (layout.zones[zone]?.mode ?? 'stack') === 'tabs' && members.length > 1;
  const behind = tabbed && zoneFront(layout, zone, members) !== id;
  return createPortal(
    // in a tabbed zone the selected tab right beside the panel already names it: the header drops its title (kept for
    // screen readers) instead of showing the name twice
    <DockPanel className={`dock-window ${className ?? ''}`} title={title} titleHidden={tabbed} tabLabel={tabLabel} strip={strip} tools={tools}
      side={it.side} state={it.state} at={it.at} sides={sides} accents={accents} hidden={behind} motion={closing ? 'closing' : motion} panelRef={(e) => { el.current = e; }}
      onSide={(side) => store.set(id, { side }, def)} onState={(state) => store.set(id, { state }, def)}
      onMove={(at) => store.set(id, { at }, def)} onClose={() => store.close(id)}>
      {children}
    </DockPanel>,
    target,
  );
}

/** The deck store from inside a DockDeck (for a window's own buttons). */
export function useDockDeck(): DockDeckStore | null { return useContext(Ctx)?.store ?? null; }
