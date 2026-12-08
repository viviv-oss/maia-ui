// PanelGrid is new in maia-ui (not in merope), on the glass, hairline and accent tokens of merope src/styles/base.css
// @ snapshot/flow-engine (df1621e).
// PanelGrid and PanelGridItem (built here for starfield's Streams cockpit, 8 Dec 2026: "let me move around the panels
// and create a grid like system so that I can resize and adjust them however I want"). A dashboard of panels on a
// column grid that the person arranges: in Arrange mode each panel gets a handle to drag it before or after another
// panel, a grip on its right edge for its width (in columns), one on its bottom edge for its height (double-click: fit
// its content again) and one in the corner for both. Keyboard: on the handle, arrows move it earlier or later,
// Shift+Left/Right make it narrower or wider, Shift+Up/Down shorter or taller. The layout is saved per storage key.
//   Panels flow in rows (dense packing fills gaps); a panel's height is its content's own (measured) until it is given
//   one. Items register through context, so a PanelGridItem may sit inside other components, but the grid lays out
//   only its own DOM children: wrappers between them need `display: contents`. Under 720 px wide every panel takes the
//   full width. The pure layout maths (readPanelLayout, movePanel, resizePanel, rowsFor) is tested.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';

export interface PanelSize { /** Width in columns, 1..columns. */ cols: number; /** Height in grid rows; null fits the content. */ rows: number | null }
export interface PanelLayout { /** Panel ids in their order; ids not listed follow in their default order. */ order: string[]; sizes: Record<string, PanelSize> }
export interface PanelDefault { cols: number; rows?: number | null }

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const int = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : null);

export const emptyPanelLayout = (): PanelLayout => ({ order: [], sizes: {} });

/** A saved layout read defensively: junk is dropped, sizes clamped to the grid. */
export function readPanelLayout(raw: unknown, columns: number, maxRows = 2000): PanelLayout {
  const out = emptyPanelLayout();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r.order)) for (const id of r.order) if (typeof id === 'string' && ID.test(id) && !out.order.includes(id)) out.order.push(id);
  if (r.sizes && typeof r.sizes === 'object' && !Array.isArray(r.sizes)) {
    for (const [id, v] of Object.entries(r.sizes as Record<string, unknown>)) {
      if (!ID.test(id) || !v || typeof v !== 'object') continue;
      const s = v as Record<string, unknown>;
      const cols = int(s.cols, 1, columns);
      if (cols === null) continue;
      out.sizes[id] = { cols, rows: s.rows === null || s.rows === undefined ? null : int(s.rows, 1, maxRows) };
    }
  }
  return out;
}

/** The order the panels show in: the saved order first (only ids that exist), then the rest in their default order. */
export function panelOrder(layout: PanelLayout, ids: readonly string[]): string[] {
  const known = layout.order.filter((id) => ids.includes(id));
  return [...known, ...ids.filter((id) => !known.includes(id))];
}

/** Moves `id` to just before (or after) `target`. */
export function movePanel(layout: PanelLayout, ids: readonly string[], id: string, target: string, after = false): PanelLayout {
  if (id === target) return layout;
  const order = panelOrder(layout, ids).filter((x) => x !== id);
  const at = order.indexOf(target);
  if (at < 0) return layout;
  order.splice(after ? at + 1 : at, 0, id);
  return { ...layout, order };
}

/** Moves `id` by `step` places (−1 earlier, +1 later), clamped to the ends. */
export function nudgePanel(layout: PanelLayout, ids: readonly string[], id: string, step: number): PanelLayout {
  const order = panelOrder(layout, ids);
  const i = order.indexOf(id);
  if (i < 0) return layout;
  const j = Math.max(0, Math.min(order.length - 1, i + step));
  if (j === i) return layout;
  order.splice(i, 1);
  order.splice(j, 0, id);
  return { ...layout, order };
}

/** Sets a panel's size (clamped). `rows: null` fits its content again. */
export function resizePanel(layout: PanelLayout, id: string, size: Partial<PanelSize>, fallback: PanelSize, columns: number, maxRows = 2000): PanelLayout {
  const cur = layout.sizes[id] ?? fallback;
  const cols = size.cols === undefined ? cur.cols : int(size.cols, 1, columns) ?? cur.cols;
  const rows = size.rows === undefined ? cur.rows : size.rows === null ? null : int(size.rows, 1, maxRows);
  return { ...layout, sizes: { ...layout.sizes, [id]: { cols, rows } } };
}

/** Grid rows that hold `px` of content plus the gap under it. */
export const rowsFor = (px: number, rowHeight: number, gap: number) => Math.max(1, Math.ceil((Math.max(0, px) + gap) / rowHeight));
/** The content height a panel of `rows` rows gets. */
export const heightFor = (rows: number, rowHeight: number, gap: number) => Math.max(0, rows * rowHeight - gap);

interface GridCtx {
  arrange: boolean;
  columns: number; rowHeight: number; gap: number;
  order: string[];
  sizeOf: (id: string) => PanelSize;
  register: (id: string) => () => void;
  move: (id: string, target: string, after: boolean) => void;
  nudge: (id: string, step: number) => void;
  resize: (id: string, size: Partial<PanelSize>) => void;
  grid: () => HTMLElement | null;
}
const Ctx = createContext<GridCtx | null>(null);

const load = (key: string | undefined, columns: number): PanelLayout => {
  if (!key) return emptyPanelLayout();
  try { return readPanelLayout(JSON.parse(localStorage.getItem(key) ?? 'null'), columns); } catch { return emptyPanelLayout(); }
};

export interface PanelGridProps {
  /** Names the region ("Stream cockpit panels"). */
  label: string;
  /** Saves the layout on this machine (localStorage). */
  storageKey?: string;
  /** Arrange mode: handles and grips show. */
  arrange: boolean;
  /** Each panel's starting size; panels without one take the full width. */
  defaults?: Record<string, PanelDefault>;
  /** The starting order (ids); others follow in the order they mount. */
  defaultOrder?: readonly string[];
  columns?: number;
  /** One grid row in px. Default 4. */
  rowHeight?: number;
  /** Space between panels in px. Default 12. */
  gap?: number;
  /** Bumped to reset the saved layout (the page's Reset button). */
  resetKey?: number;
  className?: string;
  children: ReactNode;
}

export function PanelGrid({ label, storageKey, arrange, defaults = {}, defaultOrder = [], columns = 12, rowHeight = 4, gap = 12, resetKey = 0, className, children }: PanelGridProps) {
  const [layout, setLayout] = useState<PanelLayout>(() => load(storageKey, columns));
  const [mounted, setMounted] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setLayout(emptyPanelLayout()); try { if (storageKey) localStorage.removeItem(storageKey); } catch { /* private mode */ } }, [resetKey, storageKey]);
  // each change starts from the newest layout (two quick key presses both count) and is saved as it lands
  const save = useCallback((f: (l: PanelLayout) => PanelLayout) => setLayout((l) => { const next = f(l); if (next !== l) { try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* private mode */ } } return next; }), [storageKey]);
  const ids = useMemo(() => { const known = defaultOrder.filter((id) => mounted.includes(id)); return [...known, ...mounted.filter((id) => !known.includes(id))]; }, [mounted, defaultOrder]);
  const order = useMemo(() => panelOrder(layout, ids), [layout, ids]);
  // stable, so a panel registers once (a new function per layout change re-registered every panel in a loop)
  const register = useCallback((id: string) => { setMounted((m) => (m.includes(id) ? m : [...m, id])); return () => setMounted((m) => m.filter((x) => x !== id)); }, []);
  const fallback = useCallback((id: string): PanelSize => { const d = defaults[id]; return { cols: Math.min(columns, Math.max(1, d?.cols ?? columns)), rows: d?.rows ?? null }; }, [defaults, columns]);
  const ctx = useMemo<GridCtx>(() => ({
    arrange, columns, rowHeight, gap, order,
    sizeOf: (id) => layout.sizes[id] ?? fallback(id),
    register,
    move: (id, target, after) => save((l) => movePanel(l, ids, id, target, after)),
    nudge: (id, step) => save((l) => nudgePanel(l, ids, id, step)),
    resize: (id, size) => save((l) => resizePanel(l, id, size, fallback(id), columns)),
    grid: () => ref.current,
  }), [arrange, columns, rowHeight, gap, order, layout, fallback, save, ids, register]);
  return (
    <Ctx.Provider value={ctx}>
      <div ref={ref} className={`panel-grid${className ? ` ${className}` : ''}`} data-arrange={arrange || undefined} role="region" aria-label={label}
        style={{ '--panel-grid-cols': columns, '--panel-grid-row': `${rowHeight}px`, '--panel-grid-gap': `${gap}px` } as CSSProperties}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

export interface PanelGridItemProps { id: string; /** Said by the handle and grips ("Mixer"). */ label: string; className?: string; children: ReactNode }

/** One panel. Outside a PanelGrid it renders its children as they are. */
export function PanelGridItem({ id, label, className, children }: PanelGridItemProps) {
  const g = useContext(Ctx);
  const inner = useRef<HTMLDivElement>(null);
  const [auto, setAuto] = useState(1);
  const [dragging, setDragging] = useState(false);
  const register = g?.register;
  useEffect(() => register?.(id), [register, id]);
  const size = g?.sizeOf(id);
  useEffect(() => {
    const el = inner.current;
    if (!g || !el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setAuto(rowsFor(el.scrollHeight, g.rowHeight, g.gap)));
    ro.observe(el);
    setAuto(rowsFor(el.scrollHeight, g.rowHeight, g.gap));
    return () => ro.disconnect();
  }, [g?.rowHeight, g?.gap, size?.rows]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g || !size) return <>{children}</>;
  const { columns, rowHeight, gap } = g;
  const rows = size.rows ?? auto;
  const style: CSSProperties = { gridColumn: `span ${size.cols}`, gridRow: `span ${rows}`, order: g.order.indexOf(id) };
  if (size.rows !== null) style.height = heightFor(size.rows, rowHeight, gap) + gap;

  // move: drag the handle over another panel; left half drops before it, right half after
  const targetAt = (x: number, y: number): { id: string; after: boolean; el: HTMLElement } | null => {
    const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-panel-id]');
    const t = hit?.dataset.panelId;
    if (!hit || !t || t === id || !g.grid()?.contains(hit)) return null;
    const b = hit.getBoundingClientRect();
    return { id: t, after: x > b.left + b.width / 2, el: hit };
  };
  let marked: HTMLElement | null = null;
  const mark = (el: HTMLElement | null, after?: boolean) => {
    if (marked && marked !== el) marked.removeAttribute('data-panel-drop');
    marked = el;
    if (el) el.setAttribute('data-panel-drop', after ? 'after' : 'before');
  };
  const moveDown = (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setDragging(true);
    const mv = (ev: PointerEvent) => { const t = targetAt(ev.clientX, ev.clientY); mark(t?.el ?? null, t?.after); };
    const up = (ev: PointerEvent) => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      const t = ev.type === 'pointerup' ? targetAt(ev.clientX, ev.clientY) : null;
      mark(null); setDragging(false);
      if (t) g.move(id, t.id, t.after);
    };
    // on the window, not the handle: the pointer leaves the handle at once, and capture can be refused
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  // resize: a grip drags the width (whole columns) and/or the height (grid rows)
  const gripDown = (axis: 'x' | 'y' | 'xy') => (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const item = e.currentTarget.closest<HTMLElement>('.panel-grid-item'), grid = g.grid();
    if (!item || !grid) return;
    const start = item.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    const colW = (grid.clientWidth + gap) / columns;
    const startRows = size.rows ?? auto;
    const mv = (ev: PointerEvent) => {
      const next: Partial<PanelSize> = {};
      if (axis !== 'y') next.cols = Math.round((start.width + gap + ev.clientX - sx) / colW);
      if (axis !== 'x') next.rows = Math.max(1, startRows + Math.round((ev.clientY - sy) / rowHeight));
      g.resize(id, next);
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const handleKey = (e: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    if (!e.shiftKey) { g.nudge(id, step); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') g.resize(id, { cols: size.cols + step });
    else g.resize(id, { rows: Math.max(1, (size.rows ?? auto) + step * Math.max(1, Math.round(40 / rowHeight))) });
  };
  return (
    <div className={`panel-grid-item${className ? ` ${className}` : ''}`} data-panel-id={id} data-fixed={size.rows !== null || undefined} data-dragging={dragging || undefined} style={style}>
      <div ref={inner} className="panel-grid-body">{children}</div>
      {g.arrange && <>
        <button type="button" className="panel-grid-handle" onPointerDown={moveDown} onKeyDown={handleKey}
          aria-label={`Move ${label}. Arrows move it, Shift with arrows resizes it. ${size.cols} of ${columns} columns wide.`}
          title={`Drag to move ${label}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>
          <span>{label}</span><span className="panel-grid-size">{size.cols}/{columns}{size.rows === null ? '' : ' · fixed'}</span>
        </button>
        <span className="panel-grid-grip" data-axis="x" aria-hidden="true" onPointerDown={gripDown('x')} title={`Drag to change ${label}'s width`} />
        <span className="panel-grid-grip" data-axis="y" aria-hidden="true" onPointerDown={gripDown('y')} onDoubleClick={() => g.resize(id, { rows: null })} title={`Drag to change ${label}'s height; double-click to fit its content`} />
        <span className="panel-grid-grip" data-axis="xy" aria-hidden="true" onPointerDown={gripDown('xy')} onDoubleClick={() => g.resize(id, { rows: null })} title={`Drag to resize ${label}`} />
      </>}
    </div>
  );
}
