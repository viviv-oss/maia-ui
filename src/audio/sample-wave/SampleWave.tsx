// maia-ui SampleWave: a loaded sample's waveform with its play region and loop or slice marks, not in merope (style
// of merope @ snapshot/flow-engine (df1621e)); ported 15 Dec 2026 from ozo modules/synths/sampler/SamplerPanel.tsx
// @ ozo 02061b9. A still picture: it draws when its props or its size change and never animates, so Reduce Motion
// has nothing to stop. No engine import: the host passes the samples (or peaks) and the region and loop values.
import { useEffect, useRef } from 'react';
import { ScopeFrame } from '../scope-frame/ScopeFrame';

export interface SampleWaveProps {
  /** What the wave shows, in the corner and as the accessible name (the sound, its root, its length...). */
  label: string;
  /** The sample's channels; the first is drawn. Or give `peaks` instead. */
  channels?: readonly ArrayLike<number>[];
  /** Precomputed peaks, 0..1 each, drawn mirrored about the middle. Used when there are no `channels`. */
  peaks?: ArrayLike<number>;
  /** The play region, 0..1 of the sample (either order). */
  start?: number;
  end?: number;
  /** Show the loop marks. */
  loop?: boolean;
  /** The loop, 0..1 of the sample. */
  loopStart?: number;
  loopEnd?: number;
  /** Slice points, 0..1 of the sample: dashed lines, shown instead of the loop marks when there are any. */
  slices?: readonly number[];
  /** The sample plays backwards: everything is drawn mirrored, as it will sound. */
  reverse?: boolean;
  height?: number;
  className?: string;
}

/** The lowest and highest sample in each of `cols` columns (one column per pixel). Pure. */
export function waveColumns(d: ArrayLike<number>, cols: number): { lo: Float32Array; hi: Float32Array } {
  const n = Math.max(0, Math.floor(cols)), lo = new Float32Array(n), hi = new Float32Array(n);
  const per = Math.max(1, Math.floor(d.length / Math.max(1, n)));
  for (let x = 0; x < n; x++) {
    let a = 0, b = 0;
    for (let i = x * per; i < (x + 1) * per && i < d.length; i++) { const v = d[i]!; if (v < a) a = v; if (v > b) b = v; }
    lo[x] = a; hi[x] = b;
  }
  return { lo, hi };
}

export interface WaveMarks {
  /** The play region across, 0..1, left edge first. */
  region: [number, number];
  /** Lines across, 0..1; dashed ones are slices. */
  lines: { at: number; dashed: boolean }[];
}

/** Where the region and the loop or slice lines sit across, mirrored when reversed. Pure. */
export function waveMarks({ start = 0, end = 1, loop = false, loopStart = 0, loopEnd = 1, slices, reverse = false }: Omit<SampleWaveProps, 'label'>): WaveMarks {
  const X = (f: number) => { const c = Math.max(0, Math.min(1, f)); return reverse ? 1 - c : c; };
  const a = X(Math.min(start, end)), b = X(Math.max(start, end));
  const lines = slices && slices.length ? slices.map((s) => ({ at: X(s), dashed: true }))
    : loop ? [{ at: X(loopStart), dashed: false }, { at: X(loopEnd), dashed: false }] : [];
  return { region: [Math.min(a, b), Math.max(a, b)], lines };
}

/** A sample's waveform in maia-ui's ScopeFrame, with its play region tinted and its loop or slices marked. */
export function SampleWave({ label, channels, peaks, start = 0, end = 1, loop = false, loopStart = 0, loopEnd = 1, slices, reverse = false, height = 120, className }: SampleWaveProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = () => {
      const g = c.getContext('2d');
      if (!g) return;
      const dpr = devicePixelRatio || 1;
      const w = (c.width = Math.max(1, Math.round(c.clientWidth * dpr))), h = (c.height = Math.max(1, Math.round(c.clientHeight * dpr)));
      g.clearRect(0, 0, w, h);
      const first = channels?.[0];
      if (!first && !(peaks && peaks.length)) return;
      const css = getComputedStyle(c);
      const ink = css.getPropertyValue('--sw-wave').trim(), mark = css.getPropertyValue('--sw-mark').trim();
      // The wave: a bar per pixel from the lowest to the highest sample, mirrored if reversed.
      g.fillStyle = ink; g.globalAlpha = 0.75;
      if (first) {
        const { lo, hi } = waveColumns(first, w);
        for (let x = 0; x < w; x++) { const px = reverse ? w - 1 - x : x; g.fillRect(px, h / 2 - hi[x]! * h * 0.45, 1, Math.max(1, (hi[x]! - lo[x]!) * h * 0.45)); }
      } else if (peaks) {
        const bw = w / peaks.length;
        for (let i = 0; i < peaks.length; i++) { const p = peaks[i]! * h * 0.45, at = reverse ? w - (i + 1) * bw : i * bw; g.fillRect(at, h / 2 - p, Math.max(1, bw), Math.max(1, p * 2)); }
      }
      const m = waveMarks({ start, end, loop, loopStart, loopEnd, slices, reverse });
      // The play region, tinted.
      g.globalAlpha = 0.18; g.fillStyle = mark;
      g.fillRect(m.region[0] * w, 0, (m.region[1] - m.region[0]) * w, h);
      // Loop or slice lines.
      g.globalAlpha = 0.9; g.strokeStyle = mark; g.lineWidth = dpr;
      for (const l of m.lines) { g.setLineDash(l.dashed ? [3, 3] : []); g.beginPath(); g.moveTo(l.at * w, 0); g.lineTo(l.at * w, h); g.stroke(); }
      g.setLineDash([]); g.globalAlpha = 1;
    };
    draw();
    // Redraw on a resize only; nothing runs between changes.
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    return () => ro.disconnect();
  }, [channels, peaks, start, end, loop, loopStart, loopEnd, slices, reverse]);

  return (
    <div className={`sample-wave${className ? ` ${className}` : ''}`} role="img" aria-label={label}>
      <ScopeFrame canvasRef={ref} height={height} label={label} />
    </div>
  );
}
