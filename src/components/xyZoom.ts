// maia-ui helper built here (not in Merope), in Merope's style (the XYPad marks of merope src/styles/base.css @
// snapshot/flow-engine (df1621e)): semantic zoom for XYPad marks, 6 Dec 2026, for ozo fm's genre matrix ("subgenres
// phase in and out as it could get dense but as the cursor gets closer"). Pure: points and a cursor in, XYMark[] out.
//
// Parents (points with no `parent`) are always there. A child fades and grows in as the cursor comes within `reach`
// of it (fully present inside `near`) and fades out as the cursor leaves. Labels go to the parents and the nearest
// `labels` children; a label that would overlap one already placed is hidden (its dot stays), so the field never
// crowds. Under Reduce Motion the CSS drops the scaling and keeps the fade.
import type { XYMark } from './Controls';

export interface ZoomPoint {
  id: string;
  label: string;
  /** 0..1 from left to right, 0..1 from bottom to top. */
  x: number;
  y: number;
  /** The parent's id; none makes this a parent. */
  parent?: string;
}

export interface ZoomOptions {
  /** Distance (in field units) at which a child starts to appear. Default 0.3. */
  reach?: number;
  /** Distance inside which a child is fully present. Default 0.1. */
  near?: number;
  /** How many children may carry a label at once. Default 4. */
  labels?: number;
  /** Field aspect (width / height), so distances and label boxes are round. Default 4 / 3. */
  aspect?: number;
  /** A label's size in field units: width per character and height. Default 0.017 and 0.06. */
  charWidth?: number;
  lineHeight?: number;
  /** The field's size in px, when known: label boxes are then sized from real 9-10 px type (narrow fields declutter
   *  more). Overrides charWidth and lineHeight. */
  fieldPx?: { width: number; height: number };
}

const smooth = (e0: number, e1: number, v: number) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** The marks to draw for a cursor at (x, y): presence, tier and which labels show. */
export function zoomMarks(points: readonly ZoomPoint[], at: { x: number; y: number }, o: ZoomOptions = {}): XYMark[] {
  const reach = o.reach ?? 0.3, near = o.near ?? 0.1, aspect = o.aspect ?? 4 / 3;
  const cw = o.fieldPx ? 5.6 / Math.max(80, o.fieldPx.width) : (o.charWidth ?? 0.017);
  const lh = o.fieldPx ? 14 / Math.max(60, o.fieldPx.height) : (o.lineHeight ?? 0.06);
  const dist = (p: ZoomPoint) => Math.hypot((p.x - at.x) * aspect, p.y - at.y) / Math.max(1, aspect);
  const marks = points.map((p) => {
    const d = dist(p);
    const presence = p.parent ? 1 - smooth(near, reach, d) : 1;
    return { p, d, presence };
  });
  // Label priority: the nearest first, parents ahead of children at the same distance; children need some presence.
  const kids = marks.filter((m) => m.p.parent && m.presence > 0.35).sort((a, b) => a.d - b.d).slice(0, o.labels ?? 4);
  const order = [...marks.filter((m) => !m.p.parent), ...kids].sort((a, b) => a.d - b.d - (a.p.parent ? 0 : 0.05) + (b.p.parent ? 0 : 0.05));
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const labelled = new Set<string>();
  for (const m of order) {
    // anchored as the CSS anchors it: inward near either edge (data-edge), centred elsewhere
    const w = m.p.label.length * cw, x0 = m.p.x < 0.18 ? m.p.x : m.p.x > 0.82 ? m.p.x - w : m.p.x - w / 2;
    const box = { x0, x1: x0 + w, y0: m.p.y + 0.01, y1: m.p.y + 0.01 + lh };
    if (placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
    placed.push(box);
    labelled.add(m.p.id);
  }
  return marks.map(({ p, presence }) => ({
    id: p.id, label: p.label, x: p.x, y: p.y, presence: Number(presence.toFixed(3)),
    tier: p.parent ? 'child' : 'parent', showLabel: labelled.has(p.id),
  }));
}
