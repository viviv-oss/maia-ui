// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// SpectrumBars: a tiny level visual, a row of CSS bars driven by numbers (0..1), for a mini player or a now-playing
// chip. No canvas, no WebGL: each bar is a span scaled on Y. Feed it bandLevels() from an AnalyserNode's
// getByteFrequencyData. Idle (no levels, or `active` false) it rests as short even bars. Decorative by default
// (aria-hidden); pass a label to expose it as an image with that name.
import type { CSSProperties } from 'react';

/** Split byte frequency data (0..255 per bin) into `count` bands, log-spaced from `lo` (fraction of the bins) up, as
 *  0..1 levels. Pure, so it can run per frame without allocating more than the result. */
export function bandLevels(bins: ArrayLike<number>, count: number, lo = 0.004, hi = 0.6): number[] {
  const n = bins.length;
  const out: number[] = [];
  if (!n || count <= 0) return out;
  const a = Math.max(1, Math.floor(lo * n)), b = Math.max(a + count, Math.floor(hi * n));
  for (let i = 0; i < count; i++) {
    const s = Math.floor(a * Math.pow(b / a, i / count));
    const e = Math.max(s + 1, Math.floor(a * Math.pow(b / a, (i + 1) / count)));
    let sum = 0;
    for (let j = s; j < e && j < n; j++) sum += bins[j];
    out.push(Math.min(1, sum / ((Math.min(e, n) - s) * 255)));
  }
  return out;
}

export interface SpectrumBarsProps {
  /** One level per bar, 0..1. */
  levels: readonly number[];
  /** Bars to draw when idle (and the count when levels is shorter). Default: levels.length or 8. */
  count?: number;
  /** false: rest at the idle height whatever the levels say. */
  active?: boolean;
  /** Height in px (default 18). */
  height?: number;
  /** An accessible name; without it the bars are decorative. */
  label?: string;
  className?: string;
}

export function SpectrumBars({ levels, count, active = true, height = 18, label, className }: SpectrumBarsProps) {
  const n = count ?? (levels.length || 8);
  const bars = Array.from({ length: n }, (_, i) => (active ? Math.max(0.08, Math.min(1, levels[i] ?? 0)) : 0.12));
  return (
    <span className={['spectrum-bars', active ? 'is-active' : '', className].filter(Boolean).join(' ')}
      style={{ '--sb-h': `${height}px` } as CSSProperties}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {bars.map((v, i) => <i key={i} style={{ transform: `scaleY(${v.toFixed(3)})` }} />)}
    </span>
  );
}
