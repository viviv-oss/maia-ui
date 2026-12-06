// maia-ui SpacePad, new here (not in merope; its field style @ snapshot/flow-engine (df1621e)), 6 Dec 2026: the 3D companion of XYPad. Points sit in a space (x, y and a
// third axis z), a fourth value shows as colour along a palette, families are soft clusters with labels that face
// the camera, and the puck is a glowing orb dragged on its own z plane. Canvas 2D with a small perspective projection
// (spaceMath.ts): no WebGL, no libraries. Loaded lazily by MapSpacePad, so pages that never open Space never load it;
// import it directly from 'maia-ui/space-pad'.
//
// Cost: draws only when something changed (a prop, a drag, the camera easing, the slow auto-turn), at most 30 fps,
// 8 fps in Performance mode; nothing while offscreen or in a hidden tab. Comfort: Reduce Motion, Calm visuals and
// Performance mode stop the auto-turn and the glow, and the flatten morph becomes a cut under Reduce Motion.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { comfortState, subscribeComfort } from '../theme/comfort';
import { Slider } from './Controls';
import { DEFAULT_CAMERA, easeCamera, labelLeft, paletteAt, spaceDrag, spaceProject, spaceWords, spaceZoom, type SpaceCamera, type SpacePoint, type SpaceZoomOptions, type Vec3 } from './spaceMath';

export interface SpacePadProps {
  label: string;
  x: number;
  y: number;
  z: number;
  /** The readout, e.g. the genre under the puck. Also the start of the aria-valuetext (which adds all three axes). */
  display: string;
  onChange: (x: number, y: number, z: number) => void;
  /** Called once when a drag, scroll or key press settles. */
  onCommit?: (x: number, y: number, z: number) => void;
  points: readonly SpacePoint[];
  /** Axis names: [low, high]. */
  xAxis?: [string, string];
  yAxis?: [string, string];
  zAxis?: [string, string];
  /** The fourth value's name, e.g. ['dry', 'airy'] (in the legend). */
  wAxis?: [string, string];
  /** Colours for the fourth value, low to high (hex). Default: the theme's --track-0..3. */
  palette?: readonly string[];
  /** Colour of a loved spot's star. Default: the palette's last stop. */
  starColor?: string;
  /** A travelled path, oldest first: drawn as a fading trail. */
  trail?: readonly Vec3[];
  /** Kept moments: small diamonds with their own short trails. */
  kept?: readonly { id: string; label: string; at: Vec3; path?: readonly Vec3[] }[];
  /** true morphs the view flat (into the Map) and calls onFlat when it lands. */
  flatten?: boolean;
  onFlat?: () => void;
  /** Start flat and morph out into the space (on by default: Map and Space read as one thing). */
  unfold?: boolean;
  /** A slow turn while idle. Off under Reduce Motion, Calm visuals and Performance mode. Default true. */
  autoRotate?: boolean;
  /** Called when this device draws the space too slowly; MapSpacePad falls back to the Map. */
  onWeak?: () => void;
  zoom?: SpaceZoomOptions;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const FAST = 1000 / 30;
const SLOW = 1000 / 8;

function readComfort() {
  const s = comfortState();
  return { reduced: s.reduceMotion, still: s.reduceMotion || s.calm || s.performance, perf: s.performance };
}

/** The 3D genre-map style pad. See the header for cost and comfort. */
export function SpacePad({
  label, x, y, z, display, onChange, onCommit, points, xAxis, yAxis, zAxis, wAxis, palette, starColor, trail = [], kept = [],
  flatten = false, onFlat, unfold = true, autoRotate = true, onWeak, zoom,
}: SpacePadProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [comfort, setComfort] = useState(readComfort);
  useEffect(() => subscribeComfort(() => setComfort(readComfort())), []);

  // Everything the loop reads lives in one ref, so props never restart it.
  const live = useRef({ onChange, x, y, z, points, trail, kept, palette, starColor, flatten, onFlat, onWeak, zoom, comfort, autoRotate, dirty: true });
  Object.assign(live.current, { onChange, x, y, z, points, trail, kept, palette, starColor, flatten, onFlat, onWeak, zoom, comfort, autoRotate, dirty: true });
  const cam = useRef<SpaceCamera>({ ...DEFAULT_CAMERA, flat: unfold && !comfort.reduced ? 1 : 0 });
  const goal = useRef<SpaceCamera>({ ...DEFAULT_CAMERA });
  const kick = useRef<() => void>(() => {});
  const size = useRef({ w: 320, h: 240 });
  const idle = useRef(0);

  useEffect(() => {
    const c = canvas.current, box = host.current;
    const g = c?.getContext('2d');
    if (!c || !box || !g) { live.current.onWeak?.(); return; }
    const css = getComputedStyle(c);
    const tok = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    const ink = tok('--ink', '#f6f6f3'), dim = tok('--ink-dim', 'rgba(246,246,243,0.62)'), faint = tok('--ink-faint', 'rgba(246,246,243,0.38)');
    const line = tok('--hairline-soft', 'rgba(255,255,255,0.08)');
    const font = tok('--font', 'system-ui, sans-serif');
    const stops = () => (live.current.palette?.length ? live.current.palette : [0, 1, 2, 3].map((i) => tok(`--track-${i}`, ['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a'][i]!)));

    let raf = 0, last = 0, on = true, frames = 0, slowFrames = 0, weakSaid = false;
    const resize = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(live.current.comfort.perf ? 1 : 2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
      size.current = { w: Math.max(80, r.width), h: Math.max(60, r.height) };
      c.width = Math.round(size.current.w * dpr);
      c.height = Math.round(size.current.h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      live.current.dirty = true;
      kick.current();
    };

    const draw = () => {
      const L = live.current, { w, h } = size.current, cm = cam.current, pal = stops();
      const glow = !L.comfort.still;
      const pr = (p: Vec3) => spaceProject(p, cm, w, h);
      const fog = (d: number) => 1 - 0.45 * clamp01((d + 0.6) / 1.2) * (1 - cm.flat);
      g.clearRect(0, 0, w, h);
      const t = 1 - cm.flat;

      // the box: floor grid and the edges, fading in as the view leaves the Map
      if (t > 0.02) {
        g.lineWidth = 1;
        g.strokeStyle = line;
        g.globalAlpha = t;
        g.beginPath();
        for (let i = 0; i <= 4; i++) {
          const v = i / 4;
          let a = pr({ x: v, y: 0, z: 0 }), b = pr({ x: v, y: 0, z: 1 });
          g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy);
          a = pr({ x: 0, y: 0, z: v }); b = pr({ x: 1, y: 0, z: v });
          g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy);
        }
        for (const [px, pz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
          const a = pr({ x: px, y: 0, z: pz }), b = pr({ x: px, y: 1, z: pz });
          g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy);
        }
        g.stroke();
        // the puck's plane: the slice you drag on
        g.strokeStyle = faint;
        g.globalAlpha = 0.35 * t;
        g.beginPath();
        [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]].forEach(([px, py], i) => { const p = pr({ x: px!, y: py!, z: L.z }); if (i) g.lineTo(p.sx, p.sy); else g.moveTo(p.sx, p.sy); });
        g.stroke();
        g.globalAlpha = 1;
      }

      const marks = spaceZoom(L.points, { x: L.x, y: L.y, z: L.z }, cm, w, h, L.zoom);
      // family clusters: a soft cloud at each family, coloured by its children's mean fourth value
      const kidsW = new Map<string, number[]>();
      for (const m of L.points) if (m.parent) (kidsW.get(m.parent) ?? kidsW.set(m.parent, []).get(m.parent)!).push(m.w ?? 0.5);
      for (const m of marks) {
        if (m.parent) continue;
        const ws = kidsW.get(m.id) ?? [m.w ?? 0.5];
        const col = paletteAt(pal, ws.reduce((a, b) => a + b, 0) / ws.length);
        const r = Math.min(w, h) * 0.16 * m.p.scale;
        const grad = g.createRadialGradient(m.p.sx, m.p.sy, 0, m.p.sx, m.p.sy, r);
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.13 * fog(m.p.depth) * (0.5 + 0.5 * (m.heat ?? 1));
        g.fillStyle = grad;
        g.beginPath(); g.arc(m.p.sx, m.p.sy, r, 0, Math.PI * 2); g.fill();
      }

      // trails: the travelled path, then each kept moment's
      const path = (list: readonly Vec3[], colour: string, alpha: number, width: number) => {
        if (list.length < 2) return;
        g.strokeStyle = colour;
        g.lineWidth = width;
        g.lineCap = 'round';
        for (let i = 1; i < list.length; i++) {
          const a = pr(list[i - 1]!), b = pr(list[i]!);
          g.globalAlpha = alpha * (i / list.length);
          g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy); g.stroke();
        }
        g.globalAlpha = 1;
      };
      path(L.trail, pal[0] ?? ink, 0.7, 1.5);
      for (const k of L.kept) if (k.path) path(k.path, pal[1] ?? ink, 0.35, 1);

      // the points, far to near, faded by depth; unvisited ones dimmer (fog of war), visited ones glow a little
      const order = [...marks].sort((a, b) => b.p.depth - a.p.depth);
      for (const m of order) {
        if (m.presence <= 0.01) continue;
        const col = paletteAt(pal, m.w ?? 0.5);
        const heat = m.heat ?? 1;
        const a = m.presence * fog(m.p.depth) * (0.4 + 0.6 * heat);
        const r = (m.parent ? 2.2 : 3.2) * m.p.scale * (0.6 + 0.4 * m.presence);
        if (glow && heat > 0.05) {
          const hr = r * (2.5 + 3 * heat);
          const gr = g.createRadialGradient(m.p.sx, m.p.sy, 0, m.p.sx, m.p.sy, hr);
          gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = 0.25 * heat * m.presence;
          g.fillStyle = gr;
          g.beginPath(); g.arc(m.p.sx, m.p.sy, hr, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = a;
        g.fillStyle = col;
        g.beginPath(); g.arc(m.p.sx, m.p.sy, r, 0, Math.PI * 2); g.fill();
        if (m.loved) {
          g.globalAlpha = Math.max(0.6, a);
          g.fillStyle = L.starColor ?? pal[pal.length - 1] ?? ink;
          g.font = `${Math.round(9 * m.p.scale)}px ${font}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('★', m.p.sx + r + 4, m.p.sy - r - 2);
        }
      }

      // kept moments: small diamonds
      g.strokeStyle = pal[1] ?? ink;
      g.lineWidth = 1;
      for (const k of L.kept) {
        const p = pr(k.at), s = 3.5 * p.scale;
        g.globalAlpha = 0.85 * fog(p.depth);
        g.beginPath(); g.moveTo(p.sx, p.sy - s); g.lineTo(p.sx + s, p.sy); g.lineTo(p.sx, p.sy + s); g.lineTo(p.sx - s, p.sy); g.closePath(); g.stroke();
      }

      // labels: always upright (they face the camera), anchored inside the field
      g.textAlign = 'left';
      g.textBaseline = 'bottom';
      for (const m of order) {
        if (!m.showLabel || m.presence < 0.35) continue;
        const parent = !m.parent;
        g.font = `${parent ? 500 : 400} ${parent ? 10 : 9}px ${font}`;
        const lw = g.measureText(m.label).width;
        g.globalAlpha = m.presence * fog(m.p.depth) * (parent ? 0.95 : 0.85);
        g.fillStyle = parent ? dim : faint;
        g.fillText(m.label, labelLeft(m.p.sx, lw, w), m.p.sy - 6);
      }

      // the puck: a glowing orb, with a thread down to the floor so its height reads in the space
      const puck = pr({ x: L.x, y: L.y, z: L.z });
      if (t > 0.02) {
        const floor = pr({ x: L.x, y: 0, z: L.z });
        g.globalAlpha = 0.4 * t;
        g.strokeStyle = faint;
        g.setLineDash([2, 3]);
        g.beginPath(); g.moveTo(puck.sx, puck.sy); g.lineTo(floor.sx, floor.sy); g.stroke();
        g.setLineDash([]);
      }
      const orb = 6.5 * puck.scale;
      if (glow) {
        const gr = g.createRadialGradient(puck.sx, puck.sy, 0, puck.sx, puck.sy, orb * 4);
        gr.addColorStop(0, pal[0] ?? ink); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.45;
        g.fillStyle = gr;
        g.beginPath(); g.arc(puck.sx, puck.sy, orb * 4, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = ink;
      g.beginPath(); g.arc(puck.sx, puck.sy, orb, 0, Math.PI * 2); g.fill();
      g.strokeStyle = pal[0] ?? ink;
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(puck.sx, puck.sy, orb + 2.5, 0, Math.PI * 2); g.stroke();
    };

    const tick = (now: number) => {
      raf = 0;
      if (!on) return;
      const L = live.current;
      const gap = L.comfort.perf ? SLOW : FAST;
      if (now - last < gap - 1) { raf = requestAnimationFrame(tick); return; }
      const dt = last ? now - last : FAST;
      last = now;
      // the camera: the flatten morph, then the slow idle turn
      const target: SpaceCamera = { ...goal.current, flat: L.flatten ? 1 : 0 };
      const spin = L.autoRotate && !L.comfort.still && !L.flatten && performance.now() - idle.current > 2500;
      if (spin) goal.current.yaw += dt * 0.00006;
      const from = cam.current;
      cam.current = L.comfort.reduced ? target : easeCamera(from, { ...target, yaw: goal.current.yaw }, Math.min(1, dt / 220));
      const moving = Math.abs(cam.current.flat - target.flat) > 0.002 || Math.abs(cam.current.yaw - goal.current.yaw) > 0.0005 || Math.abs(cam.current.pitch - goal.current.pitch) > 0.0005;
      if (!moving && L.flatten && cam.current.flat > 0.99) { cam.current.flat = 1; const f = L.onFlat; L.onFlat = undefined; f?.(); }
      const t0 = performance.now();
      draw();
      const cost = performance.now() - t0;
      L.dirty = false;
      // a weak device: drawing itself (not a throttled or busy frame clock) takes over 40 ms in most of 24 frames
      if (!weakSaid && !document.hidden) {
        frames++;
        if (cost > 40) slowFrames++;
        if (frames >= 24 && slowFrames > 16) { weakSaid = true; L.onWeak?.(); }
      }
      if (moving || spin || L.dirty) raf = requestAnimationFrame(tick);
    };
    kick.current = () => { if (on && !raf && !document.hidden) raf = requestAnimationFrame(tick); };

    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    ro?.observe(box);
    resize();
    const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => { on = e?.isIntersecting ?? true; if (on) kick.current(); });
    seen?.observe(box);
    const vis = () => kick.current();
    document.addEventListener('visibilitychange', vis);
    // wheel moves the puck along z (a non-passive listener, so the rail does not scroll under it)
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const L = live.current;
      const nz = clamp01(L.z - e.deltaY * 0.0015);
      idle.current = performance.now();
      L.onChange(L.x, L.y, nz);
    };
    box.addEventListener('wheel', wheel, { passive: false });
    kick.current();
    return () => {
      on = false;
      ro?.disconnect();
      seen?.disconnect();
      document.removeEventListener('visibilitychange', vis);
      box.removeEventListener('wheel', wheel);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => { kick.current(); });
  // The flatten lands even where frames do not run (a background tab, a stalled page): after the morph's time, at most.
  useEffect(() => {
    if (!flatten) return;
    const t = setTimeout(() => { cam.current = { ...cam.current, flat: 1 }; live.current.onFlat?.(); }, comfort.reduced ? 0 : 700);
    return () => clearTimeout(t);
  }, [flatten]);

  // pointers: one finger or the left button drags the puck on its plane; the right button or two fingers orbit
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ mode: 'puck' | 'orbit'; moved: boolean } | null>(null);
  const pos = () => ({ x: live.current.x, y: live.current.y, z: live.current.z });

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a synthetic or ended pointer */ }
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    idle.current = performance.now();
    const orbit = e.button === 2 || ptrs.current.size >= 2 || e.altKey;
    drag.current = { mode: orbit ? 'orbit' : 'puck', moved: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = ptrs.current.get(e.pointerId);
    if (!prev || !drag.current) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!dx && !dy) return;
    drag.current.moved = true;
    idle.current = performance.now();
    if (drag.current.mode === 'orbit') {
      // two fingers: each finger moves the view half as far, so their midpoint drives it
      const k = ptrs.current.size >= 2 ? 0.5 : 1;
      goal.current = { ...goal.current, yaw: goal.current.yaw + dx * 0.01 * k, pitch: Math.max(-1.2, Math.min(1.2, goal.current.pitch + dy * 0.008 * k)) };
      kick.current();
      return;
    }
    const n = spaceDrag(pos(), dx, dy, cam.current, size.current.w, size.current.h);
    onChange(n.x, n.y, n.z);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    ptrs.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const d = drag.current;
    if (ptrs.current.size) return;
    drag.current = null;
    if (!d) return;
    if (!d.moved && d.mode === 'puck') {
      // a tap on a point goes there
      const r = e.currentTarget.getBoundingClientRect();
      const tx = e.clientX - r.left, ty = e.clientY - r.top;
      let best: SpacePoint | null = null, bd = 14;
      for (const p of live.current.points) {
        const q = spaceProject(p, cam.current, size.current.w, size.current.h);
        const dd = Math.hypot(q.sx - tx, q.sy - ty);
        if (dd < bd) { bd = dd; best = p; }
      }
      if (best) { onChange(best.x, best.y, best.z); onCommit?.(best.x, best.y, best.z); return; }
    }
    const p = pos();
    if (d.mode === 'puck') onCommit?.(p.x, p.y, p.z);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const p = pos();
    if (e.altKey && e.key.startsWith('Arrow')) {
      e.preventDefault();
      idle.current = performance.now();
      const o: Record<string, [number, number]> = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] };
      const [dy, dp] = o[e.key] ?? [0, 0];
      goal.current = { ...goal.current, yaw: goal.current.yaw + dy, pitch: Math.max(-1.2, Math.min(1.2, goal.current.pitch + dp)) };
      kick.current();
      return;
    }
    const moves: Record<string, [number, number, number]> = {
      ArrowLeft: [-step, 0, 0], ArrowRight: [step, 0, 0], ArrowUp: [0, step, 0], ArrowDown: [0, -step, 0],
      PageUp: [0, 0, step], PageDown: [0, 0, -step], ']': [0, 0, step], '[': [0, 0, -step],
    };
    if (e.key === 'Home') { e.preventDefault(); goal.current = { ...DEFAULT_CAMERA }; kick.current(); return; }
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    const n = { x: clamp01(p.x + m[0]), y: clamp01(p.y + m[1]), z: clamp01(p.z + m[2]) };
    onChange(n.x, n.y, n.z);
    onCommit?.(n.x, n.y, n.z);
  };

  const valuetext = spaceWords(display, { x, y, z }, { x: xAxis, y: yAxis, z: zAxis });
  return (
    <div className="space-pad">
      <div
        ref={host}
        className="space-field"
        role="slider"
        tabIndex={0}
        aria-label={`${label} (space)`}
        // A slider needs a number: it is the left-right axis (what the plain arrows move first); the text carries all three.
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamp01(x) * 100)}
        aria-valuetext={valuetext}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Alt+ArrowLeft Alt+ArrowRight Home"
        data-glow={comfort.still ? 'off' : 'on'}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={onKey}
      >
        <canvas ref={canvas} className="space-canvas" aria-hidden="true" />
      </div>
      <div className="space-depth">
        <Slider label={zAxis ? `${zAxis[0]} → ${zAxis[1]}` : 'Depth'} value={Number(z.toFixed(2))} min={0} max={1} step={0.01}
          display={`${Math.round(z * 100)}%`} onChange={(v) => { onChange(x, y, v); onCommit?.(x, y, v); }} effects={false} />
      </div>
      <span className="xy-axes space-axes">
        {xAxis ? <span>{xAxis[0]} → {xAxis[1]}</span> : <span />}
        {yAxis ? <span>{yAxis[0]} ↑ {yAxis[1]}</span> : <span />}
        {wAxis ? <span className="space-legend" style={{ '--space-legend': `linear-gradient(90deg, ${(palette ?? ['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a']).join(', ')})` } as CSSProperties}>{wAxis[0]} <i aria-hidden="true" /> {wAxis[1]}</span> : null}
      </span>
      <span className="space-hint">Drag to move · scroll or [ ] for depth · right-drag, two fingers or Alt+arrows to turn</span>
    </div>
  );
}

export default SpacePad;
