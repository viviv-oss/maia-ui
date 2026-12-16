// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). Added 16 Dec 2026 for ozo's
// satas (a saturation plugin on a sagging battery); drawn first as a stand-in in the design pass ozo-grit-page, then
// ozo-satas-page.
// RailScope: a scope of a short stretch of output (left and right overlaid, the input faint behind them) with the
// supply rails (+ and -) drawn as dashed lines where the battery holds them now: as the rail sags you see the wave
// flatten against it. It fills its box, takes a frame (or a callback polled each frame) and does no DSP.
// Glow: on by default; off with `glow={false}`, in Performance mode (prop, or <html data-performance="on">, which also
// caps it at 8 fps) and with Reduce Motion. <html data-live="always"> keeps it drawing in a plugin window whose WebKit
// thinks it is hidden.
import { useEffect, useRef, useState, type CSSProperties } from 'react';

export interface RailFrame {
  /** The input, faint behind the output (optional). */
  input?: ArrayLike<number>;
  left: ArrayLike<number>;
  /** Right channel (optional; drawn under the left). */
  right?: ArrayLike<number>;
}

/* Pure helpers (tested) */

/** Where a sample sits: 0 in the middle, ±1 at `amp` of the half height (default 0.42), held at the box's edges. */
export function railY(v: number, height: number, amp = 0.42): number {
  const mid = height / 2, x = Number.isFinite(v) ? v : 0;
  return Math.min(height, Math.max(0, mid - x * amp * height));
}
/** The rail's colour by how far it has sagged: ok above 0.6, warn above 0.35, else error. */
export const railTone = (rail: number): 'ok' | 'warn' | 'error' => (rail > 0.6 ? 'ok' : rail > 0.35 ? 'warn' : 'error');
/** A rail's text: the share of full as volts on a nominal 9 V cell ("rail 7.2 V"). */
export const railText = (rail: number, volts = 9): string => `rail ${(Math.round(Math.min(1, Math.max(0, rail)) * volts * 10) / 10).toFixed(1)} V`;

export interface RailScopeProps {
  label: string;
  /** The waves: a frame, or a callback polled each frame (null keeps the last). */
  frame: RailFrame | null | (() => RailFrame | null);
  /** The rail now, 0..1 of full scale (null hides the rails). A number or a callback. */
  rail?: number | null | (() => number | null);
  /** Volts the full rail stands for, in its text (default 9). */
  volts?: number;
  /** Colours of the left and right traces (default two of the accent's neighbours). */
  colors?: [string, string];
  glow?: boolean;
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

export function RailScope(props: RailScopeProps) {
  const { label, className, style } = props;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const ref = useRef(props);
  ref.current = props;
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(([e]) => { const r = e!.contentRect; setSize([Math.floor(r.width), Math.floor(r.height)]); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const [w, h] = size;
    const c = canvas.current, g = c?.getContext('2d');
    if (!c || !g || w <= 0 || h <= 0) return;
    let env = readEnv(), raf = 0, timer: ReturnType<typeof setTimeout> | 0 = 0, last = 0, dead = false;
    let lastFrame: RailFrame | null = null;
    const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    c.width = w * dpr; c.height = h * dpr;
    const draw = () => {
      const p = ref.current;
      const f = typeof p.frame === 'function' ? p.frame() : p.frame;
      if (f) lastFrame = f;
      const rail = typeof p.rail === 'function' ? p.rail() : p.rail;
      const cs = getComputedStyle(c);
      const tok = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
      const perf = p.performance ?? env.performance;
      const glow = (p.glow ?? true) && !perf && !env.reduceMotion;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.strokeStyle = tok('--rail-scope-grid', tok('--hairline-soft', 'rgba(255,255,255,0.06)')); g.lineWidth = 1;
      for (let i = 1; i < 8; i++) { const x = Math.round((w * i) / 8) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      g.beginPath(); g.moveTo(0, Math.round(h / 2) + 0.5); g.lineTo(w, Math.round(h / 2) + 0.5); g.stroke();
      if (rail !== null && rail !== undefined && Number.isFinite(rail)) {
        const tone = railTone(rail);
        const col = tone === 'ok' ? tok('--meter-low', '#8affc1') : tone === 'warn' ? tok('--warn', '#ffc97a') : tok('--error', '#ff8f8f');
        g.setLineDash([6, 5]); g.strokeStyle = col; g.globalAlpha = 0.8; g.lineWidth = 1.5;
        for (const v of [rail, -rail]) { const y = railY(v, h); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        g.setLineDash([]); g.globalAlpha = 1;
        g.fillStyle = col; g.font = `11px ${tok('--font-sans', 'system-ui')}`;
        g.fillText(railText(rail, p.volts ?? 9), 8, Math.max(12, railY(rail, h) - 5));
      }
      const fr = lastFrame;
      if (!fr) return;
      const trace = (buf: ArrayLike<number> | undefined, col: string, alpha: number, lw: number, shine: boolean) => {
        if (!buf || buf.length < 2) return;
        g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = lw;
        if (shine) { g.shadowColor = col; g.shadowBlur = 6; }
        g.beginPath();
        for (let i = 0; i < buf.length; i++) { const x = (i / (buf.length - 1)) * w, y = railY(buf[i]!, h); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke(); g.shadowBlur = 0; g.globalAlpha = 1;
      };
      const [lc, rc] = p.colors ?? [tok('--accent', '#7cc4ff'), tok('--accent-2', '#c39bff')];
      trace(fr.input, tok('--ink-faint', 'rgba(255,255,255,0.35)'), 0.5, 1, false);
      trace(fr.right, resolveColour(c, rc, '#c39bff'), 0.85, 1.6, glow);
      trace(fr.left, resolveColour(c, lc, '#7cc4ff'), 0.95, 1.6, glow);
    };
    const live = () => typeof ref.current.frame === 'function' || typeof ref.current.rail === 'function';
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
  }, [size]);
  useEffect(() => { wake.current(); });

  return (
    <div ref={box} className={`rail-scope${className ? ` ${className}` : ''}`} style={style}>
      <canvas ref={canvas} role="img" aria-label={label} style={{ width: size[0], height: size[1] }} />
    </div>
  );
}
