// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). Added 17 Dec 2026 for Viviv
// Audio's Level, Voxov and Limil: a dynamics processor's static curve on dB axes (input across, output up, from `floor`
// to 0 dBFS), the "no change" diagonal dashed behind it, a dot riding the curve at the input level now, and a tick at
// the threshold. Read-only; it does no DSP. TransferCurve is the same idea on linear axes, for clippers.
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';

/** The output level (dB) for an input level (dB). */
export type DynamicsFn = (inDb: number) => number;

export const DYNAMICS_SIZES = { min: 64, max: 240, default: 120 } as const;
export const clampDynamicsSize = (px: number) => Math.min(DYNAMICS_SIZES.max, Math.max(DYNAMICS_SIZES.min, Math.round(px) || DYNAMICS_SIZES.default));

/** Where a level pair sits in the box: input across, output up, `floor` at the corner, 0 dBFS at the far edges. */
export function dynamicsPoint(inDb: number, outDb: number, size: number, floor = -60): { x: number; y: number } {
  const t = (d: number) => Math.min(1, Math.max(0, (d - floor) / -floor));
  return { x: t(inDb) * size, y: (1 - t(outDb)) * size };
}

/** The curve sampled at n+1 inputs from `floor` to 0 dB: [inDb, outDb] pairs (a bad output reads as the input). */
export function sampleDynamics(curve: DynamicsFn, n: number, floor = -60): [number, number][] {
  const out: [number, number][] = [];
  const m = Math.max(1, n);
  for (let i = 0; i <= m; i++) {
    const x = floor + (-floor * i) / m, y = curve(x);
    out.push([x, Number.isFinite(y) ? y : x]);
  }
  return out;
}

export interface DynamicsCurveProps {
  /** Spoken name, e.g. "Compressor curve: 4 to 1 from -18 dB". */
  label: string;
  curve: DynamicsFn;
  /** The input level now (dBFS): a number, or a callback polled each frame (null hides the dot). */
  point?: number | null | (() => number | null);
  /** A tick on both axes at the threshold (dBFS). */
  threshold?: number;
  /** The quietest dBFS on the axes. Default -60. */
  floor?: number;
  /** 64 to 240 px. Default 120. */
  size?: number;
  /** The curve's and dot's colour. Default the accent. */
  color?: string;
  /** Performance mode: no glow, the dot at 8 fps. Also read from <html data-performance="on">. */
  performance?: boolean;
  fps?: number;
  className?: string;
  style?: CSSProperties;
}

function readEnv() {
  const el = typeof document === 'undefined' ? null : document.documentElement;
  const motion = el?.getAttribute('data-motion');
  return {
    performance: el?.getAttribute('data-performance') === 'on',
    alwaysLive: el?.getAttribute('data-live') === 'always',
    reduceMotion: motion ? motion === 'reduce' : typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

function resolveColour(el: Element, c: string, fallback: string): string {
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(c.trim());
  if (!m) return c;
  return getComputedStyle(el).getPropertyValue(m[1]!).trim() || m[2]?.trim() || fallback;
}

export function DynamicsCurve(props: DynamicsCurveProps) {
  const { label, className, style } = props;
  const size = clampDynamicsSize(props.size ?? DYNAMICS_SIZES.default);
  const floor = props.floor && props.floor < 0 ? props.floor : -60;
  const canvas = useRef<HTMLCanvasElement>(null);
  const ref = useRef(props);
  ref.current = props;
  const pts = useMemo(() => sampleDynamics(props.curve, size, floor), [props.curve, size, floor]);
  const ptsRef = useRef(pts);
  ptsRef.current = pts;
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    let env = readEnv(), raf = 0, timer: ReturnType<typeof setTimeout> | 0 = 0, last = 0, dead = false;
    const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    c.width = size * dpr; c.height = size * dpr;
    const draw = () => {
      const p = ref.current;
      const cs = getComputedStyle(c);
      const tok = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
      const grid = tok('--dynamics-curve-grid', tok('--hairline-soft', 'rgba(255,255,255,0.08)'));
      const ident = tok('--dynamics-curve-identity', tok('--ink-faint', 'rgba(255,255,255,0.3)'));
      const accent = tok('--accent', '#7cc4ff');
      const hue = resolveColour(c, p.color ?? 'var(--accent)', accent);
      const glow = !(p.performance ?? env.performance) && !env.reduceMotion;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.lineWidth = 1; g.strokeStyle = grid; g.beginPath();
      for (let d = -12; d > floor; d -= 12) {
        const q = dynamicsPoint(d, d, size, floor), x = Math.round(q.x) + 0.5, y = Math.round(q.y) + 0.5;
        g.moveTo(x, 0); g.lineTo(x, size); g.moveTo(0, y); g.lineTo(size, y);
      }
      g.stroke();
      g.strokeStyle = ident; g.globalAlpha = 0.6; g.setLineDash([2, 3]);
      g.beginPath(); g.moveTo(0, size); g.lineTo(size, 0); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      if (p.threshold !== undefined && Number.isFinite(p.threshold)) {
        const q = dynamicsPoint(p.threshold, p.threshold, size, floor);
        g.strokeStyle = hue; g.globalAlpha = 0.7; g.beginPath();
        g.moveTo(q.x, size); g.lineTo(q.x, size - 6); g.moveTo(0, q.y); g.lineTo(6, q.y); g.stroke(); g.globalAlpha = 1;
      }
      g.strokeStyle = hue; g.lineWidth = size >= 120 ? 2.25 : 1.75; g.lineJoin = 'round';
      if (glow) { g.shadowColor = hue; g.shadowBlur = 8; }
      g.beginPath();
      ptsRef.current.forEach(([x, y], i) => { const q = dynamicsPoint(x, y, size, floor); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
      g.stroke(); g.shadowBlur = 0;
      const raw = typeof p.point === 'function' ? p.point() : p.point;
      if (raw !== null && raw !== undefined && Number.isFinite(raw) && raw > floor) {
        const y = p.curve(raw), q = dynamicsPoint(raw, Number.isFinite(y) ? y : raw, size, floor);
        g.fillStyle = hue;
        if (glow) { g.shadowColor = hue; g.shadowBlur = 8; }
        g.beginPath(); g.arc(q.x, q.y, size >= 120 ? 4 : 3, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
      }
    };
    const live = () => typeof ref.current.point === 'function';
    const loop = (now: number) => {
      raf = 0; if (timer) { clearTimeout(timer); timer = 0; }
      if (dead) return;
      const p = ref.current, perf = p.performance ?? env.performance;
      const fps = perf ? Math.min(8, p.fps ?? 30) : p.fps ?? 30;
      const shown = typeof document === 'undefined' || !document.hidden || env.alwaysLive;
      if (shown && now - last >= 1000 / Math.max(1, fps) - 2) { last = now; draw(); }
      if (live() && fps > 0) schedule();
    };
    const schedule = () => {
      if (raf || timer || dead) return;
      if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
      if (env.alwaysLive || typeof requestAnimationFrame !== 'function') timer = setTimeout(() => { timer = 0; if (raf) { cancelAnimationFrame(raf); raf = 0; } loop(performance.now()); }, 40);
    };
    wake.current = () => { draw(); if (live()) schedule(); };
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => { env = readEnv(); wake.current(); }) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-performance', 'data-motion', 'data-live'] });
    wake.current();
    return () => { dead = true; if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer); mo?.disconnect(); };
  }, [size, floor]);
  useEffect(() => { wake.current(); });

  return (
    <canvas ref={canvas} role="img" aria-label={label}
      className={`dynamics-curve${className ? ` ${className}` : ''}`}
      style={{ ...style, width: size, height: size, ['--dynamics-curve-hue' as string]: props.color }} />
  );
}
