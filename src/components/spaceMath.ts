// maia-ui helpers built here (not in merope; its XYPad style @ snapshot/flow-engine (df1621e)) for MapSpacePad / SpacePad, 6 Dec 2026: the maths of a two-mode map,
// where points sit on an X/Y field (Map) or in an X/Y/Z space (Space), with a fourth value shown as colour. Pure: no
// DOM, no React, so it is cheap to test and to reuse (a genre map, a preset map, a sample map).
//
// Coordinates are 0..1 on every axis: x left to right, y bottom to top, z near to far (low to high on the third axis).
// `flat` (0..1) morphs Space into Map: at 1 the projection is exactly the XYPad field, so the two read as one thing.

export interface SpacePoint {
  id: string;
  label: string;
  x: number;
  y: number;
  /** The third axis, 0..1. */
  z: number;
  /** The fourth value, 0..1, drawn as hue along the palette. Default 0.5. */
  w?: number;
  /** A parent's id; none makes this a parent (a family: a soft cluster with a label that always shows). */
  parent?: string;
  /** 0..1 how much it has been visited (fog of war: 0 dim, 1 a soft glow). */
  heat?: number;
  /** A loved spot: a small star. */
  loved?: boolean;
}

export interface Vec3 { x: number; y: number; z: number }

export interface SpaceCamera {
  /** Turn around the vertical axis, radians. */
  yaw: number;
  /** Tilt around the horizontal axis, radians (positive looks down from above). */
  pitch: number;
  /** 1: flat (the Map field), 0: full Space. */
  flat: number;
}

export const DEFAULT_CAMERA: SpaceCamera = { yaw: -0.55, pitch: 0.38, flat: 0 };

export interface Projected {
  /** Pixel position from the top-left. */
  sx: number;
  sy: number;
  /** Camera depth: larger is further away (for sorting and fog), about -0.9..0.9. */
  depth: number;
  /** Perspective scale (1 on the Map). */
  scale: number;
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Camera distance for the perspective, in field units. */
const EYE = 3.2;

/** Where a point lands on a view `w`×`h` px for a camera. At flat 1 it is the XYPad layout (x across, y up). */
export function spaceProject(p: Vec3, cam: SpaceCamera, w: number, h: number): Projected {
  const t = 1 - clamp01(cam.flat);
  const X = clamp01(p.x) - 0.5, Y = clamp01(p.y) - 0.5, Z = (clamp01(p.z) - 0.5) * t;
  const yaw = cam.yaw * t, pitch = cam.pitch * t;
  // yaw around Y, then pitch around X
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = Y * cp - z1 * sp, z2 = Y * sp + z1 * cp;
  const persp = EYE / (EYE + z2 * t);
  // the Map fills the field; the Space leaves a margin so a turned cube stays inside
  const fit = lerp(1, 0.58, t);
  return { sx: w / 2 + x1 * w * fit * persp, sy: h / 2 - y2 * h * fit * persp, depth: z2, scale: persp };
}

/** Move a point by a screen drag (dx, dy px) on its own z plane: the drag is solved against the projected x and y
 *  axes, so it follows the finger whichever way the space is turned. */
export function spaceDrag(p: Vec3, dx: number, dy: number, cam: SpaceCamera, w: number, h: number): Vec3 {
  const e = 0.01;
  const o = spaceProject(p, cam, w, h);
  const ax = spaceProject({ ...p, x: p.x + e }, cam, w, h), ay = spaceProject({ ...p, y: p.y + e }, cam, w, h);
  const a = (ax.sx - o.sx) / e, c = (ax.sy - o.sy) / e, b = (ay.sx - o.sx) / e, d = (ay.sy - o.sy) / e;
  const det = a * d - b * c;
  if (Math.abs(det) < 1e-6) return p;
  return { x: clamp01(p.x + (d * dx - b * dy) / det), y: clamp01(p.y + (-c * dx + a * dy) / det), z: p.z };
}

/** The camera eased toward a target (flatten morph, orbit glide). `k` is the share covered this frame. */
export function easeCamera(from: SpaceCamera, to: SpaceCamera, k: number): SpaceCamera {
  return { yaw: lerp(from.yaw, to.yaw, k), pitch: lerp(from.pitch, to.pitch, k), flat: lerp(from.flat, to.flat, k) };
}

/** A 0..1 amount in words: "low", "mid", "high" with the axis ends, e.g. "62% toward fast". */
const toward = (v: number, axis?: readonly [string, string]) => {
  const pct = Math.round(clamp01(v) * 100);
  return axis ? `${axis[0]} to ${axis[1]} ${pct}%` : `${pct}%`;
};

/** The aria-valuetext of a space pad: the readout, then all three axes in words. */
export function spaceWords(display: string, at: Vec3, axes: { x?: readonly [string, string]; y?: readonly [string, string]; z?: readonly [string, string] } = {}): string {
  return `${display}. ${toward(at.x, axes.x)}, ${toward(at.y, axes.y)}, ${toward(at.z, axes.z)}`;
}

export interface SpaceMark extends SpacePoint {
  /** 0..1 how present (children phase in near the puck). */
  presence: number;
  showLabel: boolean;
  p: Projected;
}

export interface SpaceZoomOptions {
  /** Distance (field units, 3D) where a child starts to appear. Default 0.3. */
  reach?: number;
  /** Fully present inside this. Default 0.1. */
  near?: number;
  /** Children that may carry a label at once. Default 4. */
  labels?: number;
  /** Label size in px: width per character and line height. Default 5.4 and 12. */
  charPx?: number;
  linePx?: number;
}

const smooth = (e0: number, e1: number, v: number) => { const t = clamp01((v - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

/** Semantic zoom in screen space: presence by distance to the puck (3D, fading to 2D as the view flattens), labels
 *  for families and the nearest children, any label that would overlap one already placed is hidden (its dot stays).
 *  Labels are placed in pixels, so a narrow rail declutters as well as a wide one. */
export function spaceZoom(points: readonly SpacePoint[], at: Vec3, cam: SpaceCamera, w: number, h: number, o: SpaceZoomOptions = {}): SpaceMark[] {
  const reach = o.reach ?? 0.3, near = o.near ?? 0.1, cw = o.charPx ?? 5.4, lh = o.linePx ?? 12;
  const zt = 1 - clamp01(cam.flat);
  const dist = (p: SpacePoint) => Math.hypot(p.x - at.x, p.y - at.y, (p.z - at.z) * zt);
  const marks = points.map((pt) => {
    const d = dist(pt);
    return { pt, d, presence: pt.parent ? 1 - smooth(near, reach, d) : 1, p: spaceProject(pt, cam, w, h) };
  });
  const kids = marks.filter((m) => m.pt.parent && m.presence > 0.35).sort((a, b) => a.d - b.d).slice(0, o.labels ?? 4);
  const order = [...kids, ...marks.filter((m) => !m.pt.parent).sort((a, b) => a.d - b.d)];
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const labelled = new Set<string>();
  for (const m of order) {
    const lw = m.pt.label.length * cw;
    // a label near either edge is anchored inward, so it never runs past the field
    const x0 = Math.min(Math.max(2, m.p.sx - lw / 2), w - lw - 2);
    const box = { x0, x1: x0 + lw, y0: m.p.sy - 6 - lh, y1: m.p.sy - 6 };
    if (placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
    placed.push(box);
    labelled.add(m.pt.id);
  }
  return marks.map(({ pt, presence, p }) => ({ ...pt, presence: Number(presence.toFixed(3)), showLabel: labelled.has(pt.id), p }));
}

/** Where a label starts so it stays inside a field `w` px wide: centred, or pushed in from an edge. */
export const labelLeft = (sx: number, labelWidth: number, w: number) => Math.min(Math.max(2, sx - labelWidth / 2), w - labelWidth - 2);

// ---- Visits: where someone has been on the map (per device), for a fog of war and an Explore button ----

/** Seconds heard per point id. */
export type VisitLog = Record<string, number>;

/** Add `seconds` to each id by its weight (a blend of neighbours shares the time). Returns a new log. */
export function visitAdd(log: VisitLog, weights: readonly { id: string; w: number }[], seconds: number): VisitLog {
  const next = { ...log };
  for (const { id, w } of weights) if (w > 0) next[id] = Number(((next[id] ?? 0) + w * seconds).toFixed(2));
  return next;
}

/** How visited a point looks, 0..1: soft, on a log scale, so ten minutes glows and an hour glows only a little more. */
export const visitHeat = (seconds: number, full = 600) => (seconds > 0 ? Math.min(1, Math.log1p(seconds / 20) / Math.log1p(full / 20)) : 0);

/** How many of `ids` have been heard for at least `min` seconds. */
export const heardCount = (log: VisitLog, ids: readonly string[], min = 20) => ids.filter((id) => (log[id] ?? 0) >= min).length;

/** Explore: the least-heard point worth travelling to from `from`. Unheard points first, then nearer ones (so the
 *  route stays musical: it heads for the closest new neighbourhood, not the far corner), never the one underfoot. */
export function exploreTarget<P extends { id: string; x: number; y: number; z?: number }>(points: readonly P[], log: VisitLog, from: { x: number; y: number; z?: number }, avoid: readonly string[] = []): P | null {
  let best: P | null = null, score = Infinity;
  for (const p of points) {
    if (avoid.includes(p.id)) continue;
    const d = Math.hypot(p.x - from.x, p.y - from.y, ((p.z ?? 0.5) - (from.z ?? 0.5)) * 0.6);
    if (d < 0.04) continue;
    const s = visitHeat(log[p.id] ?? 0) * 2 + d;
    if (s < score) { score = s; best = p; }
  }
  return best;
}

/** A colour along a palette for a 0..1 value (the fourth dimension): stops blended in order. */
export function paletteAt(stops: readonly string[], v: number): string {
  if (!stops.length) return '#8fb3ff';
  const hex = (s: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(s.trim()); const n = m ? parseInt(m[1]!, 16) : 0x8fb3ff; return [n >> 16, (n >> 8) & 255, n & 255]; };
  const t = clamp01(v) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(t));
  if (stops.length === 1) return stops[0]!;
  const a = hex(stops[i]!), b = hex(stops[i + 1]!), k = t - i;
  return `rgb(${a.map((c, j) => Math.round(lerp(c, b[j]!, k))).join(', ')})`;
}
