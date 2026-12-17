// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// maia-ui component built here (new 16 Dec 2026, first for cavac, the Viviv FX reverb and delay): DecayView, what you'll
// hear after one hit, as level envelopes on one time axis (an echo's repeats, a reverb's tail), in dB. The app works the
// envelopes out; the view draws them, with a grid in seconds and dB, a key, and a slow playhead that Reduce Motion stills.
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../components/Effects';

export interface DecaySeries {
  id: string;
  label: string;
  /** Its colour (a CSS colour; vivivHue(n) for the family's). */
  hue: string;
  /** Linear amplitude 0..1, evenly spaced from 0 to `span` seconds. */
  values: ArrayLike<number>;
}

export interface DecayViewProps {
  /** Read out in full by screen readers ("After one hit: …"). */
  label: string;
  series: readonly DecaySeries[];
  /** Seconds across. */
  span: number;
  height?: number;
  /** The bottom of the scale, dB (default -60). */
  floorDb?: number;
  /** Hides the dB labels and the key, for small windows. */
  compact?: boolean;
  /** A playhead sweeping the span once per `span` seconds (stilled under Reduce Motion). Default on. */
  playhead?: boolean;
}

const PAD = { left: 8, right: 8, top: 10, bottom: 16 };

/** Seconds to x across a width. */
export const decayX = (s: number, span: number, width: number): number => PAD.left + (s / span) * (width - PAD.left - PAD.right);
/** Linear amplitude to y (0 dB at the top, floorDb at the bottom, clamped). */
export function decayY(amp: number, height: number, floorDb = -60): number {
  const db = 20 * Math.log10(Math.max(amp, 1e-9));
  const t = Math.min(1, Math.max(0, (db - floorDb) / -floorDb));
  return PAD.top + (1 - t) * (height - PAD.top - PAD.bottom);
}
/** The second marks for a span: every 1 s up to 6 s, every 2 s up to 15, every 5 s beyond. */
export function decayTicks(span: number): number[] {
  const step = span <= 6 ? 1 : span <= 15 ? 2 : 5;
  const out: number[] = [];
  for (let s = 0; s <= span + 1e-9; s += step) out.push(s);
  return out;
}

export function DecayView({ label, series, span, height = 140, floorDb = -60, compact = false, playhead = true }: DecayViewProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, setW] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setW(el.clientWidth);
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = canvas.current;
    if (!c || w < 10) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(w * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(c);
    const line = css.getPropertyValue('--hairline-soft').trim() || '#333';
    const dim = css.getPropertyValue('--ink-dim').trim() || '#888';
    const head = css.getPropertyValue('--decay-head').trim() || 'rgba(255,255,255,0.35)';
    const font = css.getPropertyValue('--font').trim() || 'system-ui';
    const X = (s: number) => decayX(s, span, w), Y = (a: number) => decayY(a, height, floorDb);
    const t0 = performance.now();
    let raf = 0;
    const draw = () => {
      g.clearRect(0, 0, w, height);
      g.strokeStyle = line;
      g.lineWidth = 1;
      g.fillStyle = dim;
      g.font = `10px ${font}`;
      for (const s of decayTicks(span)) {
        g.beginPath(); g.moveTo(X(s), PAD.top - 2); g.lineTo(X(s), height - PAD.bottom + 2); g.stroke();
        g.fillText(`${s} s`, X(s) + 2, height - 3);
      }
      for (const db of [-20, -40]) {
        if (db <= floorDb) continue;
        const y = Y(10 ** (db / 20));
        g.setLineDash([2, 4]); g.beginPath(); g.moveTo(PAD.left, y); g.lineTo(w - PAD.right, y); g.stroke(); g.setLineDash([]);
        if (!compact) g.fillText(`${db} dB`, w - 44, y - 2);
      }
      for (const sr of series) {
        const n = sr.values.length;
        if (n < 2) continue;
        const at = (i: number) => (i / (n - 1)) * span;
        g.beginPath(); g.moveTo(X(0), Y(0));
        for (let i = 0; i < n; i++) g.lineTo(X(at(i)), Y(sr.values[i]!));
        g.lineTo(X(span), Y(0)); g.closePath();
        g.globalAlpha = 0.24; g.fillStyle = sr.hue; g.fill(); g.globalAlpha = 1;
        g.beginPath();
        for (let i = 0; i < n; i++) (i ? g.lineTo : g.moveTo).call(g, X(at(i)), Y(sr.values[i]!));
        g.strokeStyle = sr.hue; g.lineWidth = 1.5; g.stroke();
      }
      if (playhead && !still) {
        const p = ((performance.now() - t0) / 1000) % span;
        g.strokeStyle = head; g.lineWidth = 1;
        g.beginPath(); g.moveTo(X(p), PAD.top - 2); g.lineTo(X(p), height - PAD.bottom + 2); g.stroke();
        raf = requestAnimationFrame(draw);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [series, span, w, height, floorDb, compact, playhead, still]);
  return (
    <div className="decay-view" ref={wrap} style={{ height }}>
      <canvas ref={canvas} role="img" aria-label={label} style={{ width: w || '100%', height }} />
      {!compact ? (
        <div className="decay-view-key" aria-hidden="true">
          {series.map((s) => <span key={s.id} style={{ ['--decay-hue' as string]: s.hue }}>{s.label}</span>)}
        </div>
      ) : null}
    </div>
  );
}
