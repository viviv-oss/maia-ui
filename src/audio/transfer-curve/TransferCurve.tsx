// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). Added 16 Dec 2026 for ozo's
// lowol (a split bass processor), whose band strips each show their clipper's curve; drawn first as a stand-in in the
// design pass ozo-lowol-page (variant A, with B's live curve).
// TransferCurve: a small read-only view of a waveshaper or clipper. Input level across, output up, both from -span to
// +span; the grid's centre lines and a dashed identity line (what "no change" looks like) behind the curve, the curve
// in the band's hue, and a dot that rides it at the current input level. It takes a function or a sampled curve, and a
// live point (a number, or a callback polled each frame). It does no DSP of its own.
// Glow: on by default; off with `glow={false}` (a Plain look), in Performance mode (prop, or <html data-performance="on">,
// which also caps the dot at 8 fps) and with Reduce Motion. <html data-live="always"> keeps the dot moving in a plugin
// window whose WebKit thinks it is hidden.
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';

/* ----------------------------------------------------------------------------------------------------------------
 * Pure helpers (tested)
 * -------------------------------------------------------------------------------------------------------------- */

/** A transfer curve: a function of the input, or output values sampled evenly from -span to +span. */
export type TransferFn = ((x: number) => number) | ArrayLike<number>;

/** The sizes TransferCurve draws at (px): 40 in a cramped strip up to 168 in an editor. */
export const TRANSFER_SIZES = { min: 40, max: 168, default: 58 } as const;
export const clampTransferSize = (px: number): number =>
  Math.round(Math.min(TRANSFER_SIZES.max, Math.max(TRANSFER_SIZES.min, Number.isFinite(px) ? px : TRANSFER_SIZES.default)));

/** The curve's output at input `x`: the function's value, or the samples read with straight lines between them
 *  (held at the ends). Non-finite outputs read as 0. */
export function transferAt(curve: TransferFn, x: number, span = 1): number {
  let y: number;
  if (typeof curve === 'function') y = curve(x);
  else {
    const n = curve.length;
    if (n === 0) return 0;
    if (n === 1) y = curve[0]!;
    else {
      const p = Math.min(n - 1, Math.max(0, ((x / span + 1) / 2) * (n - 1)));
      const i = Math.min(n - 2, Math.floor(p)), t = p - i;
      y = curve[i]! + (curve[i + 1]! - curve[i]!) * t;
    }
  }
  return Number.isFinite(y) ? y : 0;
}

/** `n` evenly spaced points of the curve from -span to +span, as [input, output] pairs (what the view draws). */
export function sampleTransfer(curve: TransferFn, n: number, span = 1): [number, number][] {
  const m = Math.max(2, Math.floor(n));
  return Array.from({ length: m }, (_, i) => { const x = -span + (2 * span * i) / (m - 1); return [x, transferAt(curve, x, span)] as [number, number]; });
}

/** Where a value sits in a box of `size` px: input to x (left to right), output to y (top is +span). Out of range
 *  values are held at the edges. */
export function transferPoint(x: number, y: number, size: number, span = 1): { x: number; y: number } {
  const c = (v: number) => Math.min(1, Math.max(-1, v / span));
  return { x: ((c(x) + 1) / 2) * size, y: ((1 - c(y)) / 2) * size };
}

/** How hard the curve bends at `x`: the output as a share of the input (1 = untouched, under 1 = clipped back).
 *  Spoken in the view's name; 1 near zero input. */
export function transferSquash(curve: TransferFn, x: number, span = 1): number {
  if (Math.abs(x) < 1e-6) return 1;
  return transferAt(curve, x, span) / x;
}

/* ----------------------------------------------------------------------------------------------------------------
 * The view
 * -------------------------------------------------------------------------------------------------------------- */

export interface TransferCurveProps {
  /** Spoken name, e.g. "Top band clipper: Diode Si". */
  label: string;
  /** The curve: a function of the input, or output values sampled evenly from -span to +span. */
  curve: TransferFn;
  /** The input level now (the dot rides the curve there): a number, or a callback polled each frame (null hides it). */
  point?: number | null | (() => number | null);
  /** The axes run from -span to +span on both sides. Default 1.2 (room to see past full scale). */
  span?: number;
  /** Size in px, 40 to 168. Default 58. */
  size?: number;
  /** The curve's and dot's colour (a band's hue); any CSS colour or var(--x). Default the accent. */
  color?: string;
  /** The glow under the curve and dot. Default on; off for a Plain look. */
  glow?: boolean;
  /** Performance mode: no glow, the dot at 8 fps. Also read from <html data-performance="on">. */
  performance?: boolean;
  /** Frames per second for a live `point`. Default 30. */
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

/** Canvas can't read CSS variables: resolve "var(--name, fallback)" against the element. */
function resolveColour(el: Element, c: string, fallback: string): string {
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(c.trim());
  if (!m) return c;
  return getComputedStyle(el).getPropertyValue(m[1]!).trim() || m[2]?.trim() || fallback;
}

export function TransferCurve(props: TransferCurveProps) {
  const { label, className, style } = props;
  const size = clampTransferSize(props.size ?? TRANSFER_SIZES.default);
  const span = props.span && props.span > 0 ? props.span : 1.2;
  const canvas = useRef<HTMLCanvasElement>(null);
  const ref = useRef(props);
  ref.current = props;
  // The curve is sampled once per pixel when it (or the size) changes, not every frame.
  const pts = useMemo(() => sampleTransfer(props.curve, size + 1, span), [props.curve, size, span]);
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
      const grid = tok('--transfer-curve-grid', tok('--hairline-soft', 'rgba(255,255,255,0.08)'));
      const ident = tok('--transfer-curve-identity', tok('--ink-faint', 'rgba(255,255,255,0.3)'));
      const accent = tok('--accent', '#7cc4ff');
      const hue = resolveColour(c, p.color ?? 'var(--accent)', accent);
      const perf = p.performance ?? env.performance;
      const glow = (p.glow ?? true) && !perf && !env.reduceMotion;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      // Grid: the centre cross and the full-scale lines (dotted), then the identity diagonal.
      g.lineWidth = 1; g.strokeStyle = grid;
      const h = Math.round(size / 2) + 0.5;
      g.beginPath(); g.moveTo(0, h); g.lineTo(size, h); g.moveTo(h, 0); g.lineTo(h, size); g.stroke();
      if (span > 1) {
        const a = transferPoint(1, 1, size, span), b = transferPoint(-1, -1, size, span);
        g.setLineDash([1, 3]); g.beginPath();
        g.moveTo(a.x, 0); g.lineTo(a.x, size); g.moveTo(b.x, 0); g.lineTo(b.x, size);
        g.moveTo(0, a.y); g.lineTo(size, a.y); g.moveTo(0, b.y); g.lineTo(size, b.y); g.stroke();
      }
      g.strokeStyle = ident; g.globalAlpha = 0.6; g.setLineDash([2, 3]);
      g.beginPath(); g.moveTo(0, size); g.lineTo(size, 0); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
      // The curve.
      g.strokeStyle = hue; g.lineWidth = size >= 96 ? 2.25 : 1.75; g.lineJoin = 'round';
      if (glow) { g.shadowColor = hue; g.shadowBlur = size >= 96 ? 10 : 7; }
      g.beginPath();
      ptsRef.current.forEach(([x, y], i) => { const q = transferPoint(x, y, size, span); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
      g.stroke(); g.shadowBlur = 0;
      // The dot, riding the curve at the input now.
      const raw = typeof p.point === 'function' ? p.point() : p.point;
      if (raw !== null && raw !== undefined && Number.isFinite(raw)) {
        const q = transferPoint(raw, transferAt(p.curve, raw, span), size, span);
        g.fillStyle = hue;
        if (glow) { g.shadowColor = hue; g.shadowBlur = 8; }
        g.beginPath(); g.arc(q.x, q.y, size >= 96 ? 4 : 3, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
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
      // A stalled frame clock (a plugin window WebKit thinks is hidden) mustn't freeze the dot.
      if (env.alwaysLive || typeof requestAnimationFrame !== 'function') timer = setTimeout(() => { timer = 0; if (raf) { cancelAnimationFrame(raf); raf = 0; } loop(performance.now()); }, 40);
    };
    wake.current = () => { draw(); if (live()) schedule(); };
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => { env = readEnv(); wake.current(); }) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-performance', 'data-motion', 'data-live'] });
    wake.current();
    return () => { dead = true; if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer); mo?.disconnect(); };
  }, [size, span]);
  // Any prop change redraws (and restarts the loop if the point became live).
  useEffect(() => { wake.current(); });

  return (
    <canvas ref={canvas} role="img" aria-label={label}
      className={`transfer-curve${className ? ` ${className}` : ''}`}
      style={{ ...style, width: size, height: size, ['--transfer-curve-hue' as string]: props.color }} />
  );
}
