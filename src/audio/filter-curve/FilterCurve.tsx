// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). Added 16 Dec 2026 for ozo's
// satas, whose ladder filter shows its response with the left and right cutoffs apart when they drift; drawn first as
// the stand-in LadderView in the design pass ozo-grit-page, then ozo-satas-page.
// FilterCurve: a small read-only frequency response (log frequency across, dB up) for one or more curves, the first
// filled faintly under it. It takes functions of frequency and does no DSP of its own: the caller supplies the maths.
// It redraws when its props change; no animation loop.
import { useEffect, useRef, useState, type CSSProperties } from 'react';

export interface FilterCurveLine {
  /** The response in dB at a frequency in Hz. */
  db: (hz: number) => number;
  /** Any CSS colour or var(--x) (default the accent). */
  color?: string;
  /** Fill under it (default: the first line only). */
  fill?: boolean;
  /** Opacity, 0..1 (default 1). */
  alpha?: number;
}

/* Pure helpers (tested) */

/** x of a frequency on a log axis from minHz to maxHz over `width`, held at the edges. */
export function filterX(hz: number, width: number, minHz = 20, maxHz = 20000): number {
  if (!(hz > 0)) return 0;
  const t = Math.log(hz / minHz) / Math.log(maxHz / minHz);
  return Math.min(width, Math.max(0, t * width));
}
/** y of a level in dB between `top` dB (y 0) and `bottom` dB (y height), held at the edges; non-finite reads as bottom. */
export function filterY(db: number, height: number, top = 12, bottom = -48): number {
  if (!Number.isFinite(db)) return height;
  return Math.min(height, Math.max(0, ((top - db) / (top - bottom)) * height));
}
/** The frequencies a curve is read at: `n` points evenly spaced on the log axis, ends included. */
export function filterFreqs(n: number, minHz = 20, maxHz = 20000): number[] {
  const m = Math.max(2, Math.floor(n));
  return Array.from({ length: m }, (_, i) => minHz * (maxHz / minHz) ** (i / (m - 1)));
}

export interface FilterCurveProps {
  label: string;
  lines: FilterCurveLine[];
  minHz?: number;
  maxHz?: number;
  /** The dB range shown, [top, bottom] (default [12, -48]). */
  range?: [number, number];
  /** Grid lines at these frequencies (default 100 Hz, 1 kHz, 10 kHz). */
  marks?: number[];
  className?: string;
  style?: CSSProperties;
}

function resolveColour(el: Element, c: string, fallback: string): string {
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(c.trim());
  if (!m) return c;
  return getComputedStyle(el).getPropertyValue(m[1]!).trim() || m[2]?.trim() || fallback;
}

export function FilterCurve({ label, lines, minHz = 20, maxHz = 20000, range = [12, -48], marks = [100, 1000, 10000], className, style }: FilterCurveProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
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
    const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    c.width = w * dpr; c.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const cs = getComputedStyle(c);
    g.strokeStyle = cs.getPropertyValue('--filter-curve-grid').trim() || cs.getPropertyValue('--hairline-soft').trim() || 'rgba(255,255,255,0.06)';
    g.lineWidth = 1;
    for (const f of marks) { const x = Math.round(filterX(f, w, minHz, maxHz)) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    const zero = Math.round(filterY(0, h, range[0], range[1])) + 0.5;
    g.beginPath(); g.moveTo(0, zero); g.lineTo(w, zero); g.stroke();
    const freqs = filterFreqs(Math.max(2, Math.min(400, w)), minHz, maxHz);
    const accent = cs.getPropertyValue('--accent').trim() || '#7cc4ff';
    // Last to first, so the first line (the main one) is on top.
    for (let k = lines.length - 1; k >= 0; k--) {
      const ln = lines[k]!;
      const col = resolveColour(c, ln.color ?? 'var(--accent)', accent);
      g.beginPath();
      freqs.forEach((f, i) => { const x = filterX(f, w, minHz, maxHz), y = filterY(ln.db(f), h, range[0], range[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokeStyle = col; g.globalAlpha = ln.alpha ?? 1; g.lineWidth = 1.5; g.stroke();
      if (ln.fill ?? k === 0) { g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = col; g.globalAlpha = 0.08; g.fill(); }
      g.globalAlpha = 1;
    }
  });
  return (
    <div ref={box} className={`filter-curve${className ? ` ${className}` : ''}`} style={style}>
      <canvas ref={canvas} role="img" aria-label={label} style={{ width: size[0], height: size[1] }} />
    </div>
  );
}
