// PanelGrid is new in maia-ui (not in merope), on the glass, hairline and accent tokens of merope src/styles/base.css
// @ snapshot/flow-engine (df1621e).
// PanelGrid and PanelGridItem (built here for starfield's Streams cockpit, 8 Dec 2026: "let me move around the panels
// and create a grid like system so that I can resize and adjust them however I want"). A dashboard of panels on a
// column grid that the person arranges: in Arrange mode each panel gets a handle to drag it before or after another
// panel, a grip on its right edge for its width (in columns), one on its bottom edge for its height (double-click: fit
// its content again) and one in the corner for both. Keyboard: on the handle, arrows move it earlier or later,
// Shift+Left/Right make it narrower or wider, Shift+Up/Down shorter or taller, Option+Left/Right move its column.
// A panel may start in a given column, so panels stack in their own columns; dropping a panel on another moves it
// into that panel's column. The layout is saved per storage key, and named layouts (presets) can be saved, loaded
// and deleted from the bar that shows in Arrange mode; a page may ship its own (builtins).
//   Panels flow in rows (dense packing fills gaps); a panel's height is its content's own (measured) until it is given
//   one. Items register through context, so a PanelGridItem may sit inside other components, but the grid lays out
//   only its own DOM children: wrappers between them need `display: contents`. Under 720 px wide every panel takes the
//   full width. The pure layout maths (readPanelLayout, movePanel, resizePanel, rowsFor) is tested.
import { PillButton } from './Buttons';
import { Select, TextField } from './Controls';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { captureDrag } from '../lib/dragLock';

export interface PanelSize {
  /** Width in columns, 1..columns. */ cols: number;
  /** Height in grid rows; null fits the content. */ rows: number | null;
  /** The first column (1-based), so panels stack in their own column; null or missing flows with the rest. */ col?: number | null;
}
export interface PanelLayout { /** Panel ids in their order; ids not listed follow in their default order. */ order: string[]; sizes: Record<string, PanelSize> }
export interface PanelDefault { cols: number; rows?: number | null; col?: number | null }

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
      const col = s.col === null || s.col === undefined ? null : int(s.col, 1, columns);
      out.sizes[id] = { cols: col ? Math.min(cols, columns - col + 1) : cols, rows: s.rows === null || s.rows === undefined ? null : int(s.rows, 1, maxRows), col };
    }
  }
  return out;
}

/** The order the panels show in: the saved order first (only ids that exist), then the rest in their default order. */
export function panelOrder(layout: PanelLayout, ids: readonly string[]): string[] {
  const known = layout.order.filter((id) => ids.includes(id));
  return [...known, ...ids.filter((id) => !known.includes(id))];
}

/** Moves `id` to just before (or after) `target`. With `into` (the target's own size and the mover's), the mover joins
 *  the target's column: it takes the target's first column, narrowed to fit. */
export function movePanel(layout: PanelLayout, ids: readonly string[], id: string, target: string, after = false, into?: { target: PanelSize; mover: PanelSize; columns: number }): PanelLayout {
  if (id === target) return layout;
  const order = panelOrder(layout, ids).filter((x) => x !== id);
  const at = order.indexOf(target);
  if (at < 0) return layout;
  order.splice(after ? at + 1 : at, 0, id);
  if (!into) return { ...layout, order };
  const col = into.target.col ?? null;
  const cols = col ? Math.min(into.mover.cols, into.columns - col + 1) : into.mover.cols;
  return { ...layout, order, sizes: { ...layout.sizes, [id]: { ...into.mover, cols, col } } };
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
  const col = size.col === undefined ? cur.col ?? null : size.col === null ? null : int(size.col, 1, columns);
  let cols = size.cols === undefined ? cur.cols : int(size.cols, 1, columns) ?? cur.cols;
  if (col) cols = Math.min(cols, columns - col + 1);
  const rows = size.rows === undefined ? cur.rows : size.rows === null ? null : int(size.rows, 1, maxRows);
  return { ...layout, sizes: { ...layout.sizes, [id]: { cols, rows, col } } };
}

/** Layout presets: named layouts the person saved (read defensively, at most 24, names up to 40 characters). */
export type PanelPresets = Record<string, PanelLayout>;
export function readPanelPresets(raw: unknown, columns: number): PanelPresets {
  const out: PanelPresets = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [name, v] of Object.entries(raw as Record<string, unknown>).slice(0, 24)) {
    const n = name.trim().slice(0, 40);
    if (n) out[n] = readPanelLayout(v, columns);
  }
  return out;
}
/** The layout made whole: every panel's order and size written out, so a preset doesn't follow later defaults. */
export function fullPanelLayout(layout: PanelLayout, ids: readonly string[], sizeOf: (id: string) => PanelSize): PanelLayout {
  const sizes: Record<string, PanelSize> = {};
  for (const id of ids) sizes[id] = { ...sizeOf(id), col: sizeOf(id).col ?? null };
  return { order: panelOrder(layout, ids), sizes };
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
  /** The column a panel starts in, or null. */
  colOf: (id: string) => number | null;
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
  /** Bumped to reset the saved layout (a page's own Reset button). */
  resetKey?: number;
  /** Named layouts that come with the page (listed before the person's own; "Default" is the starting one). */
  builtins?: PanelPresets;
  className?: string;
  children: ReactNode;
}

export function PanelGrid({ label, storageKey, arrange, defaults = {}, defaultOrder = [], columns = 12, rowHeight = 4, gap = 12, resetKey = 0, builtins = {}, className, children }: PanelGridProps) {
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
  const fallback = useCallback((id: string): PanelSize => { const d = defaults[id]; const col = d?.col ? Math.min(columns, Math.max(1, d.col)) : null; const cols = Math.min(columns, Math.max(1, d?.cols ?? columns)); return { cols: col ? Math.min(cols, columns - col + 1) : cols, rows: d?.rows ?? null, col }; }, [defaults, columns]);
  const ctx = useMemo<GridCtx>(() => ({
    arrange, columns, rowHeight, gap, order,
    sizeOf: (id) => layout.sizes[id] ?? fallback(id),
    register,
    move: (id, target, after) => save((l) => movePanel(l, ids, id, target, after, { target: l.sizes[target] ?? fallback(target), mover: l.sizes[id] ?? fallback(id), columns })),
    colOf: (id) => (layout.sizes[id] ?? fallback(id)).col ?? null,
    nudge: (id, step) => save((l) => nudgePanel(l, ids, id, step)),
    resize: (id, size) => save((l) => resizePanel(l, id, size, fallback(id), columns)),
    grid: () => ref.current,
  }), [arrange, columns, rowHeight, gap, order, layout, fallback, save, ids, register]);
  // layout presets: the page's own (builtins) and the person's, saved beside the layout
  const pkey = storageKey ? `${storageKey}:presets` : null;
  const [presets, setPresets] = useState<PanelPresets>(() => { if (!pkey) return {}; try { return readPanelPresets(JSON.parse(localStorage.getItem(pkey) ?? 'null'), columns); } catch { return {}; } });
  const [picked, setPicked] = useState('');
  const [naming, setNaming] = useState('');
  const keep = (next: PanelPresets) => { setPresets(next); try { if (pkey) localStorage.setItem(pkey, JSON.stringify(next)); } catch { /* private mode */ } };
  const names = [...Object.keys(builtins), ...Object.keys(presets).filter((n) => !(n in builtins))];
  const apply = (name: string) => { const p = presets[name] ?? builtins[name]; if (!p) return; setPicked(name); save(() => readPanelLayout(p, columns)); };
  const saveAs = () => { const n = naming.trim().slice(0, 40); if (!n || n in builtins) return; keep({ ...presets, [n]: fullPanelLayout(layout, ids, (id) => layout.sizes[id] ?? fallback(id)) }); setPicked(n); setNaming(''); };
  const remove = () => { if (!(picked in presets)) return; const { [picked]: _, ...rest } = presets; keep(rest); setPicked(''); };
  return (
    <Ctx.Provider value={ctx}>
      {arrange && (storageKey || names.length > 0) && (
        <div className="panel-grid-bar" role="toolbar" aria-label={`${label}: layouts`}>
          <span className="panel-grid-bar-title">Layout</span>
          {names.length > 0 && <Select label="Load a layout" value={picked} onChange={(v) => apply(v)} options={[{ value: '', label: 'Load a layout…' }, ...names.map((n) => ({ value: n, label: n in builtins ? `${n} (built in)` : n }))]} />}
          {storageKey && <form className="panel-grid-bar-save" onSubmit={(e) => { e.preventDefault(); saveAs(); }}>
            <TextField label="Save as" value={naming} onChange={setNaming} placeholder="Jam night" />
            <PillButton type="submit" size="sm" disabled={!naming.trim() || naming.trim() in builtins}>Save layout</PillButton>
          </form>}
          {picked in presets && <PillButton size="sm" danger onClick={remove}>Delete “{picked}”</PillButton>}
          <PillButton size="sm" onClick={() => { setPicked(''); save(() => emptyPanelLayout()); }} title="Every panel back to the page's starting layout">Reset layout</PillButton>
        </div>
      )}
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
  const style: CSSProperties = { gridColumn: size.col ? `${size.col} / span ${size.cols}` : `span ${size.cols}`, gridRow: `span ${rows}`, order: g.order.indexOf(id) };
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
    // the shared drag lock, without capture (the drop target is hit-tested under the pointer)
    captureDrag(e, { capture: false });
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
    captureDrag(e, { capture: false });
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
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { g.resize(id, { col: Math.max(1, Math.min(columns, (size.col ?? 1) + step)) }); return; }
    if (!e.shiftKey) { g.nudge(id, step); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') g.resize(id, { cols: size.cols + step });
    else g.resize(id, { rows: Math.max(1, (size.rows ?? auto) + step * Math.max(1, Math.round(40 / rowHeight))) });
  };
  return (
    <div className={`panel-grid-item${className ? ` ${className}` : ''}`} data-panel-id={id} data-fixed={size.rows !== null || undefined} data-dragging={dragging || undefined} style={style}>
      <div ref={inner} className="panel-grid-body">{children}</div>
      {g.arrange && <>
        <button type="button" className="panel-grid-handle" onPointerDown={moveDown} onKeyDown={handleKey}
          aria-label={`Move ${label}. Arrows move it, Shift with arrows resizes it, Option with left and right moves its column. ${size.cols} of ${columns} columns wide${size.col ? `, from column ${size.col}` : ''}.`}
          title={`Drag to move ${label}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>
          <span>{label}</span><span className="panel-grid-size">{size.col ? `col ${size.col} · ` : ''}{size.cols}/{columns}{size.rows === null ? '' : ' · fixed'}</span>
        </button>
        <span className="panel-grid-grip" data-axis="x" aria-hidden="true" onPointerDown={gripDown('x')} title={`Drag to change ${label}'s width`} />
        <span className="panel-grid-grip" data-axis="y" aria-hidden="true" onPointerDown={gripDown('y')} onDoubleClick={() => g.resize(id, { rows: null })} title={`Drag to change ${label}'s height; double-click to fit its content`} />
        <span className="panel-grid-grip" data-axis="xy" aria-hidden="true" onPointerDown={gripDown('xy')} onDoubleClick={() => g.resize(id, { rows: null })} title={`Drag to resize ${label}`} />
      </>}
    </div>
  );
}
