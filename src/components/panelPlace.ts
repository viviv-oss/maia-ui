// panelPlace: the pure placement maths behind PanelLayer (new in maia-ui, not in merope @ snapshot/flow-engine, 15 Dec 2026). Plain rectangles in, plain
// rectangles out, so every rule is unit-tested and the same maths serves floating panels, docked strips and the phone
// sheet. The rules, learned from earlier panel work and from how docking layouts on the web do it:
//
// - The safe region: what the browser shows (visualViewport, so the on-screen keyboard and Safari's toolbars take their
//   share), less the notch and home-indicator insets, less the app's protected regions (a top band, a bottom bar).
//   Panels live only inside it. They are overlays: nothing here ever moves the page's own content.
// - A gap of PANEL_GAP px between any two panels, and between a panel and the region's edge.
// - Snap each axis on its own, within PANEL_SNAP px: to the region's edges, or flush beside a neighbour (with the gap), or in
//   line with a neighbour's edge. A neighbour only pulls on an axis when it is near on the other one.
// - Newest gives way: panels are placed oldest first; one that lands on a taken spot moves to the nearest free one.
// - Fold before overlap: with no free spot at full size, a panel shows folded (its header only). Only when even that
//   will not fit is it crowded: by default it steps aside (is not drawn) and the host is told, so it can say so.
// - Saved positions are clamped when they are read, so a layout saved on a desktop never opens off a phone's screen.

export interface PanelRect { x: number; y: number; w: number; h: number }
export interface PanelInsets { top: number; right: number; bottom: number; left: number }
export type PanelEdge = 'top' | 'right' | 'bottom' | 'left';
export type PanelSpot = 'float' | 'left' | 'right' | 'bottom';

export const PANEL_GAP = 8;
export const PANEL_SNAP = 12;
/** How close to the region's edge a dragged panel's pointer docks it there. */
export const DOCK_REACH = 28;
/** A folded panel: its header only. */
export const FOLDED_H = 44;
/** Below this width (CSS px) panels become one bottom sheet. */
export const PHONE_MAX = 600;

export const rectRight = (r: PanelRect) => r.x + r.w;
export const rectBottom = (r: PanelRect) => r.y + r.h;

/** Do two rectangles overlap (touching edges do not count)? `gap` widens the test so neighbours keep their distance. */
export function overlaps(a: PanelRect, b: PanelRect, gap = 0): boolean {
  return a.x < rectRight(b) + gap && b.x < rectRight(a) + gap && a.y < rectBottom(b) + gap && b.y < rectBottom(a) + gap;
}

/** The on-screen keyboard's height: the part of the layout viewport the visual viewport no longer shows at the bottom. */
export function keyboardInset(innerHeight: number, vv: { height: number; offsetTop: number } | null | undefined): number {
  if (!vv) return 0;
  return Math.max(0, Math.round(innerHeight - (vv.height + vv.offsetTop)));
}

/** A protected element's rectangle and the edge it guards: everything on its side of it is off limits. */
export interface PanelGuard { rect: PanelRect; edge: PanelEdge }

/** Which edge an element guards when none is given: the side of the view its centre is nearest. */
export function guessEdge(r: PanelRect, vw: number, vh: number): PanelEdge {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const d: [PanelEdge, number][] = [['top', cy], ['bottom', vh - cy], ['left', cx], ['right', vw - cx]];
  return d.sort((a, b) => a[1] - b[1])[0]![0];
}

/** The safe region panels may use. `view` is what the browser shows (visual viewport, in layout-viewport coordinates). */
export function safeRegion(view: PanelRect, insets: PanelInsets, guards: readonly PanelGuard[] = [], margin = PANEL_GAP): PanelRect {
  let top = view.y + Math.max(insets.top, 0), left = view.x + Math.max(insets.left, 0);
  let bot = rectBottom(view) - Math.max(insets.bottom, 0), rt = rectRight(view) - Math.max(insets.right, 0);
  for (const g of guards) {
    const r = g.rect;
    if (r.w <= 0 || r.h <= 0) continue; // hidden
    if (g.edge === 'top') top = Math.max(top, rectBottom(r));
    else if (g.edge === 'bottom') bot = Math.min(bot, r.y);
    else if (g.edge === 'left') left = Math.max(left, rectRight(r));
    else rt = Math.min(rt, r.x);
  }
  const x = left + margin, y = top + margin;
  return { x, y, w: Math.max(0, rt - margin - x), h: Math.max(0, bot - margin - y) };
}

/** The region's sides as insets from the layout viewport (for CSS: --layer-top and the rest). */
export function regionInsets(region: PanelRect, vw: number, vh: number): PanelInsets {
  return { top: Math.round(region.y), left: Math.round(region.x), right: Math.round(Math.max(0, vw - rectRight(region))), bottom: Math.round(Math.max(0, vh - rectBottom(region))) };
}

/** Keep a rectangle inside a region: shrink it to fit (never below `min`), then move it in. */
export function clampRect(r: PanelRect, region: PanelRect, min: { w: number; h: number } = { w: 160, h: FOLDED_H }): PanelRect {
  const w = Math.max(Math.min(min.w, region.w), Math.min(r.w, region.w));
  const h = Math.max(Math.min(min.h, region.h), Math.min(r.h, region.h));
  const x = Math.min(Math.max(r.x, region.x), rectRight(region) - w);
  const y = Math.min(Math.max(r.y, region.y), rectBottom(region) - h);
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

/** Magnetic snap, each axis on its own: region edges, neighbours' edges (flush with the gap, or in line). */
export function snapRect(r: PanelRect, region: PanelRect, others: readonly PanelRect[], reach = PANEL_SNAP, gap = PANEL_GAP): PanelRect {
  const xs: number[] = [region.x, rectRight(region) - r.w];
  const ys: number[] = [region.y, rectBottom(region) - r.h];
  for (const o of others) {
    // a neighbour pulls on x only when it is level with us (y ranges near), and on y only when it is beside us
    if (r.y < rectBottom(o) + reach && o.y < rectBottom(r) + reach) xs.push(rectRight(o) + gap, o.x - gap - r.w, o.x, rectRight(o) - r.w);
    if (r.x < rectRight(o) + reach && o.x < rectRight(r) + reach) ys.push(rectBottom(o) + gap, o.y - gap - r.h, o.y, rectBottom(o) - r.h);
  }
  const near = (v: number, list: number[]) => {
    let best = v, d = reach + 1;
    for (const c of list) { const dd = Math.abs(c - v); if (dd <= reach && dd < d) { best = c; d = dd; } }
    return best;
  };
  return { ...r, x: near(r.x, xs), y: near(r.y, ys) };
}

/** The nearest spot to `want` inside `region` that overlaps none of `taken` (with the gap), or null when there is none.
 *  Candidates: the wanted spot, then beside each taken rectangle and in the region's corners. */
export function freeSpot(want: PanelRect, region: PanelRect, taken: readonly PanelRect[], gap = PANEL_GAP): PanelRect | null {
  const fits = (c: PanelRect) => c.x >= region.x - 0.5 && c.y >= region.y - 0.5 && rectRight(c) <= rectRight(region) + 0.5 && rectBottom(c) <= rectBottom(region) + 0.5 && !taken.some((t) => overlaps(c, t, gap));
  const start = clampRect(want, region, { w: want.w, h: want.h });
  if (start.w < want.w || start.h < want.h) return null; // too big for the region at this size
  if (fits(start)) return start;
  const xs = new Set<number>([start.x, region.x, rectRight(region) - want.w]);
  const ys = new Set<number>([start.y, region.y, rectBottom(region) - want.h]);
  for (const t of taken) { xs.add(rectRight(t) + gap); xs.add(t.x - gap - want.w); ys.add(rectBottom(t) + gap); ys.add(t.y - gap - want.h); }
  let best: PanelRect | null = null, bestD = Infinity;
  for (const x of xs) for (const y of ys) {
    const c = { x, y, w: want.w, h: want.h };
    if (!fits(c)) continue;
    const d = Math.hypot(x - want.x, y - want.y);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}

export interface PlaceIn { id: string; rect: PanelRect; min?: { w: number; h: number }; /** Its folded height (a compact header). */ foldH?: number }
export interface PlaceOut { id: string; rect: PanelRect; folded: boolean; crowded: boolean }

/** Place panels oldest first (the order given): each clamped into the region, then moved to the nearest free spot;
 *  folded when only its header fits; crowded when even that will not (it takes no room: the layer hides it). */
export function arrange(panels: readonly PlaceIn[], region: PanelRect, gap = PANEL_GAP): PlaceOut[] {
  const out: PlaceOut[] = [];
  const taken: PanelRect[] = [];
  for (const p of panels) {
    const want = clampRect(p.rect, region, p.min);
    const spot = freeSpot(want, region, taken, gap);
    if (spot) { out.push({ id: p.id, rect: spot, folded: false, crowded: false }); taken.push(spot); continue; }
    const fh = Math.min(want.h, p.foldH ?? FOLDED_H);
    const fold = freeSpot({ ...want, h: fh }, region, taken, gap);
    if (fold) { out.push({ id: p.id, rect: { ...want, x: fold.x, y: fold.y }, folded: true, crowded: false }); taken.push(fold); continue; }
    out.push({ id: p.id, rect: want, folded: true, crowded: true });
  }
  return out;
}

/** Where a drop docks: the region edge the pointer is within `reach` of, or float. The top edge never docks (it is
 *  where the app's band lives); corners float. */
export function panelDockAt(px: number, py: number, region: PanelRect, allowed: readonly PanelSpot[], reach = DOCK_REACH): PanelSpot {
  const nearL = px <= region.x + reach, nearR = px >= rectRight(region) - reach, nearB = py >= rectBottom(region) - reach;
  if (nearB && !nearL && !nearR && allowed.includes('bottom')) return 'bottom';
  if (nearL && !nearB && allowed.includes('left')) return 'left';
  if (nearR && !nearB && allowed.includes('right')) return 'right';
  return 'float';
}

/** A docked panel's strip: full height down a side, or full width along the bottom, at its own size across. */
export function dockRect(dock: Exclude<PanelSpot, 'float'>, size: number, region: PanelRect): PanelRect {
  if (dock === 'bottom') { const h = Math.min(Math.max(FOLDED_H, size), region.h); return { x: region.x, y: rectBottom(region) - h, w: region.w, h }; }
  const w = Math.min(Math.max(160, size), region.w);
  return { x: dock === 'left' ? region.x : rectRight(region) - w, y: region.y, w, h: region.h };
}

/** The region left for floating panels once the docked strips have taken theirs. */
export function floatRegion(region: PanelRect, strips: readonly { dock: Exclude<PanelSpot, 'float'>; rect: PanelRect }[], gap = PANEL_GAP): PanelRect {
  let { x, y, w, h } = region;
  for (const s of strips) {
    if (s.dock === 'left') { const r = rectRight(s.rect) + gap; w -= r - x; x = r; }
    else if (s.dock === 'right') w = Math.min(w, s.rect.x - gap - x);
    else h = Math.min(h, s.rect.y - gap - y);
  }
  return { x, y, w: Math.max(0, w), h: Math.max(0, h) };
}

/** Keyboard move and resize on a focused panel header: arrows move, Alt+arrows resize; Shift takes bigger steps. */
export function keyNudge(r: PanelRect, key: string, shift: boolean, alt: boolean): PanelRect | null {
  const s = shift ? 64 : 16;
  const d: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
  const v = d[key];
  if (!v) return null;
  return alt ? { ...r, w: r.w + v[0], h: r.h + v[1] } : { ...r, x: r.x + v[0], y: r.y + v[1] };
}

/** Read a saved rectangle defensively. */
export function readRect(v: unknown): PanelRect | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const n = (k: string) => (typeof o[k] === 'number' && Number.isFinite(o[k]) ? (o[k] as number) : null);
  const x = n('x'), y = n('y'), w = n('w'), h = n('h');
  return x === null || y === null || w === null || h === null || w <= 0 || h <= 0 ? null : { x, y, w, h };
}
