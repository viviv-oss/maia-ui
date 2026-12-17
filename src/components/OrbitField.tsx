// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// OrbitField: a top-down well (or several side by side) drawn into one canvas: rings, gates on each ring as spokes,
// a hole at the centre (optionally a wormhole), and bodies orbiting with motion trails. Gates flash when the host says
// one was crossed. Bodies can be dropped in from an OrbitTray (drag and drop, with a flick for speed) or by arming a
// tray token and pressing-and-flicking in the field (works with touch); gates can be drawn and erased by clicking a
// ring. Built for kepek, ozo's gravity-well sequencer; any orbit or polar picture can use it.
//
// Cheap on purpose: the shared frame ticker (frameLoop.ts), capped at 30 fps, paused offscreen and in a hidden tab;
// the funnel ground is drawn once per resize into its own layer. Comfort: Performance mode (the `performance` prop or
// <html data-performance="on">) and Reduce Motion draw plain dots, no trails or glow, at 6 fps; Calm visuals drops
// trails. The canvas never runs anything but drawing: hosts keep their own timing.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type DragEvent as RDragEvent } from 'react';
import { type FrameClient, addFrameClient, frameEnv as env, kickFrames as kick } from './frameLoop';
import { captureDrag } from '../lib/dragLock';

export interface OrbitFieldRing {
  /** Outer edge of the band, 0..1 of the well's radius. */
  outer: number;
  /** Gate angles in turns, 0..1 (0 is up, clockwise). */
  gates: readonly number[];
  label?: string;
}

export interface OrbitFieldWell {
  rings: readonly OrbitFieldRing[];
  /** Radius of the hole, 0..1. */
  hole: number;
  /** Draw the hole as a wormhole mouth (a swirl) rather than a plain drain. */
  wormhole?: boolean;
  label?: string;
}

export interface OrbitBody {
  id: string;
  well: number;
  /** 0..1 of the well's radius. */
  r: number;
  /** Turns (unwrapped is fine). */
  theta: number;
  /** Place on the palette, 0..1. */
  hue?: number;
  /** Relative size, about 0.5..2. */
  size?: number;
  /** Brightness boost 0..1 (speed, a note). */
  glow?: number;
  label?: string;
}

/** A gate crossed: the host passes these with the time they happened (performance.now() ms). */
export interface OrbitFieldFlash { well: number; ring: number; angle: number; t: number; hue?: number }

export interface OrbitFieldDrop {
  well: number;
  r: number;
  theta: number;
  /** Flick speed round the centre, turns per second (+ clockwise), 0 if not flicked. */
  spin: number;
  /** Flick speed towards (+) or away from the centre, radius per second. */
  fall: number;
  /** The tray token's value. */
  payload: string;
}

export interface OrbitFieldPalette {
  /** The spectrum bodies and rings sweep through (two to six colours). */
  stops: readonly string[];
  /** The funnel's colour (the well's shading). */
  funnel?: string;
}

export interface OrbitFieldProps {
  label: string;
  wells: readonly OrbitFieldWell[];
  /** Read every drawn frame. */
  bodies: () => readonly OrbitBody[];
  /** Read every drawn frame: recent crossings (older than `flashMs` are ignored). */
  flashes?: () => readonly OrbitFieldFlash[];
  flashMs?: number;
  /** Animate (a transport is running). When false the field draws once and rests. */
  live: boolean;
  height?: number;
  palette?: OrbitFieldPalette;
  performance?: boolean;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  /** A tray token is armed: the next press-and-flick in the field drops it. */
  armed?: string | null;
  onDrop?: (d: OrbitFieldDrop) => void;
  /** Drawing gates: a click on a ring gives its place (the host adds or removes the gate). */
  drawGates?: boolean;
  onGate?: (g: { well: number; ring: number; angle: number }) => void;
  /** Short text under the field (a readout); also part of the accessible name. */
  caption?: string;
  className?: string;
  style?: CSSProperties;
}

/* ------------------------------------------------------------------------------------------------------------------
 * Pure helpers (tested)
 * ---------------------------------------------------------------------------------------------------------------- */

export interface FieldLayout { cx: number[]; cy: number; radius: number; width: number; height: number }

/** Wells side by side, each a circle as large as fits, with a margin. */
export function fieldLayout(width: number, height: number, wells: number): FieldLayout {
  const n = Math.max(1, wells), cell = width / n, pad = Math.max(6, Math.min(cell, height) * 0.04);
  const radius = Math.max(1, Math.min(cell / 2, height / 2) - pad);
  return { cx: Array.from({ length: n }, (_, i) => cell * (i + 0.5)), cy: height / 2, radius, width, height };
}

/** A point in the field as polar coordinates in the nearest well: r 0..1+ and theta in turns (0 up, clockwise). */
export function fieldPolar(x: number, y: number, l: FieldLayout): { well: number; r: number; theta: number } {
  let well = 0, best = Infinity;
  l.cx.forEach((cx, i) => { const d = Math.abs(x - cx); if (d < best) { best = d; well = i; } });
  const dx = x - l.cx[well]!, dy = y - l.cy;
  const theta = ((Math.atan2(dx, -dy) / (2 * Math.PI)) % 1 + 1) % 1;
  return { well, r: Math.hypot(dx, dy) / l.radius, theta };
}

/** Polar (well, r, turns) to a point. */
export function fieldPoint(well: number, r: number, theta: number, l: FieldLayout): { x: number; y: number } {
  const a = theta * 2 * Math.PI;
  return { x: (l.cx[well] ?? l.cx[0]!) + Math.sin(a) * r * l.radius, y: l.cy - Math.cos(a) * r * l.radius };
}

/** Flick from pointer samples (x, y, t ms) near the release: angular speed (turns/s, + clockwise) and fall (radius/s,
 *  + inwards), over the last `windowMs`. Zero for a still release. */
export function flickSpeed(samples: readonly { x: number; y: number; t: number }[], l: FieldLayout, windowMs = 120): { spin: number; fall: number } {
  if (samples.length < 2) return { spin: 0, fall: 0 };
  const last = samples[samples.length - 1]!;
  let first = samples[0]!;
  for (let i = samples.length - 2; i >= 0; i--) { first = samples[i]!; if (last.t - samples[i]!.t >= windowMs) break; }
  const dt = (last.t - first.t) / 1000;
  if (dt <= 0.004) return { spin: 0, fall: 0 };
  const a = fieldPolar(first.x, first.y, l), b = fieldPolar(last.x, last.y, l);
  let dth = b.theta - a.theta;
  if (dth > 0.5) dth -= 1;
  if (dth < -0.5) dth += 1;
  return { spin: dth / dt, fall: (a.r - b.r) / dt };
}

/** The ring a radius falls in (index), or -1 in the hole or past the rim. Rings are sorted rim first. */
export function ringIndexAt(well: OrbitFieldWell, r: number): number {
  const rings = [...well.rings].map((x, i) => ({ x, i })).sort((a, b) => b.x.outer - a.x.outer);
  for (let k = 0; k < rings.length; k++) {
    const inner = k + 1 < rings.length ? rings[k + 1]!.x.outer : well.hole;
    if (r <= rings[k]!.x.outer && r > inner) return rings[k]!.i;
  }
  return -1;
}

/** Snap an angle (turns) to the nearest 1/n of a turn. */
export const snapAngle = (theta: number, n: number): number => (n > 0 ? ((Math.round(theta * n) / n) % 1 + 1) % 1 : theta);

export interface OrbitFieldMode { fps: number; trails: boolean; glow: boolean; plain: boolean }

/** How often and how richly to draw. fps 0: draw once and rest. */
export function orbitFieldMode(e: { live: boolean; visible: boolean; hidden: boolean; reduceMotion: boolean; calm: boolean; performance: boolean }): OrbitFieldMode {
  const plain = e.performance || e.reduceMotion;
  if (!e.live || !e.visible || e.hidden) return { fps: 0, trails: false, glow: !plain, plain };
  if (plain) return { fps: 6, trails: false, glow: false, plain: true };
  if (e.calm) return { fps: 20, trails: false, glow: true, plain: false };
  return { fps: 30, trails: true, glow: true, plain: false };
}

/** The colour at t (0..1) along the stops, as rgb numbers. */
export function spectrumAt(stops: readonly string[], t: number): [number, number, number] {
  const rgb = stops.map(hexRgb).filter((x): x is [number, number, number] => !!x);
  if (!rgb.length) return [200, 200, 255];
  if (rgb.length === 1) return rgb[0]!;
  const u = ((t % 1) + 1) % 1, f = u * (rgb.length - 1), k = Math.min(rgb.length - 2, Math.floor(f)), w = f - k;
  const a = rgb[k]!, b = rgb[k + 1]!;
  return [0, 1, 2].map((j) => Math.round(a[j]! + (b[j]! - a[j]!) * w)) as [number, number, number];
}

function hexRgb(c: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(c.trim());
  if (m) { const h = m[1]!; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  const s = /^#([0-9a-f]{3})$/i.exec(c.trim());
  if (s) { const h = s[1]!; return [parseInt(h[0]! + h[0], 16), parseInt(h[1]! + h[1], 16), parseInt(h[2]! + h[2], 16)]; }
  return null;
}

/** Words for a screen reader. */
export function orbitFieldWords(wells: readonly OrbitFieldWell[], bodies: readonly OrbitBody[]): string {
  const w = wells.map((x, i) => `${x.label ?? `well ${i + 1}`}: ${x.rings.length} rings (${x.rings.map((r) => r.label ?? `${r.gates.length} gates`).join(', ')})`).join('; ');
  const b = bodies.length ? bodies.map((x) => `${x.label ?? x.id} at ${Math.round((1 - Math.min(1, x.r)) * 100)}% depth`).join(', ') : 'nothing orbiting';
  return `${w}. ${b}.`;
}

export const ORBIT_TOKEN_TYPE = 'application/x-maia-orbit-token';

/* ------------------------------------------------------------------------------------------------------------------
 * The renderer (plain DOM)
 * ---------------------------------------------------------------------------------------------------------------- */

const TRAIL = 18;
const DEFAULT_STOPS = ['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a'];
type G = CanvasRenderingContext2D;

class FieldRenderer implements FrameClient {
  private g: G | null;
  private ground: HTMLCanvasElement | null = null;
  private w = 0; private h = 0; private dpr = 1;
  private dirty = true; private visible = true; private nextAt = 0; private drewIdle = false;
  private trails = new Map<string, { x: Float32Array; y: Float32Array; n: number; i: number }>();
  private lastDraw = 0;
  private ro: ResizeObserver | null = null;
  private off: () => void;
  layout: FieldLayout = fieldLayout(1, 1, 1);
  props: OrbitFieldProps;

  constructor(private canvas: HTMLCanvasElement, props: OrbitFieldProps) {
    this.props = props;
    this.g = canvas.getContext('2d');
    if (typeof ResizeObserver === 'function') { this.ro = new ResizeObserver(() => { this.dirty = true; this.wake(); }); this.ro.observe(canvas); }
    this.off = addFrameClient(canvas, this);
    this.wake();
  }

  update(p: OrbitFieldProps) {
    if (p.wells !== this.props.wells || p.palette !== this.props.palette) this.dirty = true;
    this.props = p;
    this.wake();
  }
  setVisible(v: boolean) { if (v !== this.visible) { this.visible = v; this.wake(); } }
  wake() { this.drewIdle = false; this.nextAt = 0; kick(); }
  dispose() { this.off(); this.ro?.disconnect(); }

  private mode(): OrbitFieldMode {
    return orbitFieldMode({ live: this.props.live, visible: this.visible, hidden: typeof document !== 'undefined' && document.hidden, reduceMotion: env.reduceMotion, calm: env.calm, performance: this.props.performance ?? env.performance });
  }

  step(now: number): boolean {
    const m = this.mode();
    if (m.fps === 0) { if (!this.drewIdle) { this.drewIdle = true; this.draw(now, m); } return false; }
    if (now >= this.nextAt) { this.nextAt = now + 1000 / m.fps - 4; this.draw(now, m); }
    return true;
  }

  private stops() { return this.props.palette?.stops?.length ? this.props.palette.stops : DEFAULT_STOPS; }

  private resize() {
    const c = this.canvas;
    this.dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    this.w = c.width = Math.max(1, Math.round(c.clientWidth * this.dpr));
    this.h = c.height = Math.max(1, Math.round(c.clientHeight * this.dpr));
    this.layout = fieldLayout(this.w, this.h, this.props.wells.length);
    this.drawGround();
    this.dirty = false;
  }

  /** The funnel: a purple well shaded darker towards the hole, with contour rings packed tighter near the centre. */
  private drawGround() {
    if (typeof document === 'undefined') return;
    const gc = (this.ground ??= document.createElement('canvas'));
    gc.width = this.w; gc.height = this.h;
    const g = gc.getContext('2d');
    if (!g) return;
    const l = this.layout, funnel = this.props.palette?.funnel ?? '#6d3bd8';
    const fr = hexRgb(funnel) ?? [109, 59, 216];
    g.clearRect(0, 0, this.w, this.h);
    this.props.wells.forEach((well, wi) => {
      const cx = l.cx[wi]!, cy = l.cy, R = l.radius;
      const grad = g.createRadialGradient(cx, cy, R * well.hole, cx, cy, R * 1.04);
      grad.addColorStop(0, `rgba(4,2,10,1)`);
      grad.addColorStop(0.18, `rgba(${fr[0] * 0.35 | 0},${fr[1] * 0.3 | 0},${fr[2] * 0.45 | 0},0.95)`);
      grad.addColorStop(0.7, `rgba(${fr[0]},${fr[1]},${fr[2]},0.32)`);
      grad.addColorStop(1, `rgba(${fr[0]},${fr[1]},${fr[2]},0.06)`);
      g.fillStyle = grad;
      g.beginPath(); g.arc(cx, cy, R * 1.04, 0, Math.PI * 2); g.fill();
      // contour lines of the funnel, tighter near the hole (a 1/r surface seen from above)
      g.lineWidth = Math.max(1, this.dpr * 0.6);
      for (let i = 1; i <= 14; i++) {
        const r = well.hole + (1 - well.hole) * (i / 14) ** 1.8;
        g.strokeStyle = `rgba(${fr[0]},${fr[1]},${fr[2]},${0.05 + 0.1 * (1 - i / 14)})`;
        g.beginPath(); g.arc(cx, cy, r * R, 0, Math.PI * 2); g.stroke();
      }
      // rings and their gates (spokes) in the spectrum
      const stops = this.stops();
      well.rings.forEach((ring, ri) => {
        const [r, gg, b] = spectrumAt(stops, ri / Math.max(1, well.rings.length));
        g.strokeStyle = `rgba(${r},${gg},${b},0.5)`;
        g.lineWidth = this.dpr;
        g.beginPath(); g.arc(cx, cy, ring.outer * R, 0, Math.PI * 2); g.stroke();
        const inner = innerOf(well, ring);
        g.strokeStyle = `rgba(${r},${gg},${b},0.32)`;
        for (const a of ring.gates) {
          const p0 = fieldPoint(wi, inner, a, l), p1 = fieldPoint(wi, ring.outer, a, l);
          g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke();
        }
      });
      // the hole
      g.fillStyle = '#020105';
      g.beginPath(); g.arc(cx, cy, well.hole * R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(${fr[0]},${fr[1]},${fr[2]},0.9)`;
      g.lineWidth = 1.5 * this.dpr;
      g.beginPath(); g.arc(cx, cy, well.hole * R, 0, Math.PI * 2); g.stroke();
      if (well.label) {
        g.fillStyle = 'rgba(230,230,255,0.55)';
        g.font = `${11 * this.dpr}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.fillText(well.label, cx, Math.min(this.h - 4 * this.dpr, cy + R * 0.97));
      }
    });
  }

  private draw(now: number, m: OrbitFieldMode) {
    const g = this.g;
    if (!g) return;
    if (this.dirty || this.canvas.clientWidth * this.dpr !== this.w) this.resize();
    g.clearRect(0, 0, this.w, this.h);
    if (this.ground) g.drawImage(this.ground, 0, 0);
    const l = this.layout, stops = this.stops(), wells = this.props.wells;
    // A long gap between frames (a busy machine, a throttled pane) would draw trails as straight chords: start fresh.
    if (now - this.lastDraw > 120) this.trails.clear();
    this.lastDraw = now;
    // wormhole swirl
    if (!m.plain) wells.forEach((well, wi) => {
      if (!well.wormhole) return;
      const cx = l.cx[wi]!, R = l.radius * well.hole, t = now / 1000;
      for (let k = 0; k < 3; k++) {
        const [r, gg, b] = spectrumAt(stops, (t * 0.1 + k / 3) % 1);
        g.strokeStyle = `rgba(${r},${gg},${b},0.6)`;
        g.lineWidth = 1.2 * this.dpr;
        g.beginPath(); g.arc(cx, l.cy, R * (0.4 + 0.2 * k), t * (1.5 + k) , t * (1.5 + k) + Math.PI * 1.2); g.stroke();
      }
    });
    // flashes on crossed gates
    const fl = this.props.flashes?.() ?? [], life = this.props.flashMs ?? 260;
    for (const f of fl) {
      const age = now - f.t;
      if (age < 0 || age > life) continue;
      const well = wells[f.well], ring = well?.rings[f.ring];
      if (!well || !ring) continue;
      const k = 1 - age / life;
      const [r, gg, b] = spectrumAt(stops, f.hue ?? f.ring / Math.max(1, well.rings.length));
      const p0 = fieldPoint(f.well, innerOf(well, ring), f.angle, l), p1 = fieldPoint(f.well, ring.outer, f.angle, l);
      g.strokeStyle = `rgba(${r},${gg},${b},${(0.35 + 0.65 * k).toFixed(3)})`;
      g.lineWidth = (m.plain ? 2 : 2 + 3 * k) * this.dpr;
      if (m.glow) { g.shadowColor = `rgb(${r},${gg},${b})`; g.shadowBlur = 12 * k * this.dpr; }
      g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke();
      g.shadowBlur = 0;
    }
    // bodies
    const bodies = this.props.bodies(), seen = new Set<string>();
    for (const bd of bodies) {
      seen.add(bd.id);
      const p = fieldPoint(bd.well, Math.min(1.05, bd.r), bd.theta, l);
      const [r, gg, b] = spectrumAt(stops, bd.hue ?? 0);
      const size = (4 + 3 * (bd.size ?? 1)) * this.dpr * Math.max(0.6, Math.min(1.4, l.radius / (160 * this.dpr)));
      if (m.trails) {
        let tr = this.trails.get(bd.id);
        if (!tr) { tr = { x: new Float32Array(TRAIL), y: new Float32Array(TRAIL), n: 0, i: 0 }; this.trails.set(bd.id, tr); }
        tr.x[tr.i] = p.x; tr.y[tr.i] = p.y; tr.i = (tr.i + 1) % TRAIL; tr.n = Math.min(TRAIL, tr.n + 1);
        for (let k = 1; k < tr.n; k++) {
          const a = (tr.i - k - 1 + TRAIL * 2) % TRAIL, c = (tr.i - k + TRAIL * 2) % TRAIL;
          g.strokeStyle = `rgba(${r},${gg},${b},${(0.5 * (1 - k / tr.n)).toFixed(3)})`;
          g.lineWidth = size * 0.7 * (1 - k / tr.n);
          g.beginPath(); g.moveTo(tr.x[c]!, tr.y[c]!); g.lineTo(tr.x[a]!, tr.y[a]!); g.stroke();
        }
      }
      if (m.glow) {
        const halo = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * (2.4 + 1.6 * (bd.glow ?? 0)));
        halo.addColorStop(0, `rgba(${r},${gg},${b},0.55)`); halo.addColorStop(1, `rgba(${r},${gg},${b},0)`);
        g.fillStyle = halo;
        g.beginPath(); g.arc(p.x, p.y, size * (2.4 + 1.6 * (bd.glow ?? 0)), 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = m.plain ? `rgb(${r},${gg},${b})` : '#f4fbff';
      g.beginPath(); g.arc(p.x, p.y, m.plain ? size * 0.8 : size * 0.55, 0, Math.PI * 2); g.fill();
      if (!m.plain) { g.strokeStyle = `rgb(${r},${gg},${b})`; g.lineWidth = 1.5 * this.dpr; g.stroke(); }
      if (this.props.selected === bd.id) {
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = this.dpr; g.setLineDash([3 * this.dpr, 3 * this.dpr]);
        g.beginPath(); g.arc(p.x, p.y, size * 1.6, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      }
    }
    for (const id of this.trails.keys()) if (!seen.has(id)) this.trails.delete(id);
    if (!m.trails) this.trails.clear();
  }

  /** The body nearest a point, if one is close. */
  hit(x: number, y: number): string | null {
    let best: string | null = null, bd = 18 * this.dpr;
    for (const b of this.props.bodies()) {
      const p = fieldPoint(b.well, Math.min(1.05, b.r), b.theta, this.layout);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = b.id; }
    }
    return best;
  }

  toCanvas(clientX: number, clientY: number) {
    const rc = this.canvas.getBoundingClientRect();
    return { x: (clientX - rc.left) * this.dpr, y: (clientY - rc.top) * this.dpr };
  }
}

function innerOf(well: OrbitFieldWell, ring: OrbitFieldRing): number {
  let inner = well.hole;
  for (const r of well.rings) if (r.outer < ring.outer && r.outer > inner) inner = r.outer;
  return inner;
}

/* ------------------------------------------------------------------------------------------------------------------
 * React
 * ---------------------------------------------------------------------------------------------------------------- */

export function OrbitField(props: OrbitFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rr = useRef<FieldRenderer | null>(null);
  const samples = useRef<{ x: number; y: number; t: number }[]>([]);
  const down = useRef<{ x: number; y: number; id: number } | null>(null);
  const [words, setWords] = useState(() => orbitFieldWords(props.wells, []));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const r = new FieldRenderer(c, props);
    rr.current = r;
    return () => { r.dispose(); rr.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rr.current?.update(props); });
  // The accessible description changes slowly: four times a second at most, and only while live.
  useEffect(() => {
    const tick = () => setWords(orbitFieldWords(props.wells, props.bodies()));
    tick();
    if (!props.live) return;
    const id = setInterval(tick, 2000);
    return () => clearInterval(id);
  }, [props.live, props.wells]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (cx: number, cy: number) => {
    const r = rr.current!;
    const p = r.toCanvas(cx, cy);
    return { ...p, polar: fieldPolar(p.x, p.y, r.layout) };
  };

  const onPointerDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    const r = rr.current;
    if (!r) return;
    const p = at(e.clientX, e.clientY);
    if (props.drawGates && props.onGate) {
      const well = props.wells[p.polar.well];
      const ring = well ? ringIndexAt(well, p.polar.r) : -1;
      if (ring >= 0) props.onGate({ well: p.polar.well, ring, angle: p.polar.theta });
      return;
    }
    if (props.armed) {
      down.current = { x: p.x, y: p.y, id: e.pointerId };
      samples.current = [{ x: p.x, y: p.y, t: e.timeStamp }];
      captureDrag(e);
      return;
    }
    props.onSelect?.(r.hit(p.x, p.y));
  };
  const onPointerMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!down.current || down.current.id !== e.pointerId) return;
    const p = at(e.clientX, e.clientY);
    samples.current.push({ x: p.x, y: p.y, t: e.timeStamp });
    if (samples.current.length > 24) samples.current.shift();
  };
  const onPointerUp = (e: RPointerEvent<HTMLCanvasElement>) => {
    const d = down.current;
    down.current = null;
    if (!d || !props.armed || !rr.current) return;
    const start = fieldPolar(d.x, d.y, rr.current.layout);
    const f = flickSpeed(samples.current, rr.current.layout);
    if (start.r <= 1.02) props.onDrop?.({ well: start.well, r: Math.min(1, start.r), theta: start.theta, spin: f.spin, fall: f.fall, payload: props.armed });
  };
  const onDragOver = (e: RDragEvent<HTMLCanvasElement>) => {
    if (![...e.dataTransfer.types].includes(ORBIT_TOKEN_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const p = at(e.clientX, e.clientY);
    samples.current.push({ x: p.x, y: p.y, t: e.timeStamp });
    if (samples.current.length > 24) samples.current.shift();
  };
  const onDropEv = (e: RDragEvent<HTMLCanvasElement>) => {
    const payload = e.dataTransfer.getData(ORBIT_TOKEN_TYPE);
    if (!payload || !rr.current) return;
    e.preventDefault();
    const p = at(e.clientX, e.clientY);
    samples.current.push({ x: p.x, y: p.y, t: e.timeStamp });
    const f = flickSpeed(samples.current, rr.current.layout);
    samples.current = [];
    if (p.polar.r <= 1.02) props.onDrop?.({ well: p.polar.well, r: Math.min(1, p.polar.r), theta: p.polar.theta, spin: f.spin, fall: f.fall, payload });
  };
  const onKey = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'Escape') props.onSelect?.(null);
  };

  const name = `${props.label}. ${words}${props.caption ? ` ${props.caption}` : ''}`;
  return (
    <figure className={`orbit-field${props.className ? ` ${props.className}` : ''}`} style={props.style} data-armed={props.armed ? '' : undefined} data-draw={props.drawGates ? '' : undefined}>
      <span className="focus-ring-box orbit-field-box"><canvas ref={ref} className="orbit-field-canvas" style={{ height: props.height ?? 360 }} role="img" aria-label={name} tabIndex={0}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { down.current = null; }}
        onDragOver={onDragOver} onDragLeave={() => { samples.current = []; }} onDrop={onDropEv} onKeyDown={onKey} /></span>
      {props.caption ? <figcaption className="orbit-field-caption" aria-live="polite">{props.caption}</figcaption> : null}
    </figure>
  );
}

export interface OrbitTrayToken { value: string; label: string; hint?: string; hue?: number }

/** Tokens to drop into an OrbitField: drag one in (desktop), or press it to arm it and press-and-flick in the field
 *  (touch, keyboard: Enter or Space arms; `onPick` lets a host drop it at once without the field). */
export function OrbitTray({ label, tokens, armed, onArm, palette }: { label: string; tokens: readonly OrbitTrayToken[]; armed?: string | null; onArm?: (value: string | null) => void; palette?: OrbitFieldPalette }) {
  const stops = palette?.stops?.length ? palette.stops : DEFAULT_STOPS;
  return (
    <div className="orbit-tray" role="listbox" aria-label={label}>
      {tokens.map((t) => {
        const [r, g, b] = spectrumAt(stops, t.hue ?? 0);
        const on = armed === t.value;
        return (
          <button key={t.value} type="button" role="option" aria-selected={on} className="orbit-token" data-armed={on ? '' : undefined} draggable title={t.hint}
            style={{ '--orbit-token': `rgb(${r},${g},${b})` } as CSSProperties}
            onDragStart={(e) => { e.dataTransfer.setData(ORBIT_TOKEN_TYPE, t.value); e.dataTransfer.setData('text/plain', t.label); e.dataTransfer.effectAllowed = 'copy'; }}
            onClick={() => onArm?.(on ? null : t.value)}>
            <span className="orbit-token-coin" aria-hidden="true" />
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
