// Modulation display, new in maia-ui (not in merope), in the style of merope's hairline slider @ snapshot/flow-engine
// (df1621e). Two small pieces for anything an LFO or a CV cable moves:
//
// - ModMeter: a hairline strip that sits under a Param (or any control) and shows where modulation has the value now:
//   the knob's own position as a tick, the band modulation can reach, and a marker at the modulated position. Off, it
//   shows only the tick. Under Reduce Motion (or `still`) the marker is not drawn and the band stays, so nothing moves.
// - LfoScope: one cycle of a modulation shape drawn as a line (the caller samples it, so any engine's shapes work),
//   with an optional phase dot that is hidden when still.
//
// Both are display only: the control itself stays a Param, so keys, drag and screen-reader output are unchanged.
import type { CSSProperties } from 'react';
import { useComfort } from '../../components/Comfort';

/* ---------- maths (pure, tested) ---------- */

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

export interface ModGeometry {
  /** The knob's own position, 0..1. */
  base: number;
  /** The band modulation can reach, 0..1 each, lo <= hi; null when off. */
  band: [number, number] | null;
  /** The modulated position now, 0..1; null when off or still. */
  marker: number | null;
}

/**
 * Where to draw: everything clamped to 0..1, the band sorted and widened to hold the base, the marker only while on
 * and moving. `span` is the reach of modulation; without one the band runs from the base to the marker.
 */
export function modGeometry(base: number, value: number, on: boolean, still: boolean, span?: readonly [number, number]): ModGeometry {
  const b = clamp01(base);
  if (!on) return { base: b, band: null, marker: null };
  const v = clamp01(value);
  const lo0 = span ? clamp01(Math.min(span[0], span[1])) : Math.min(b, v);
  const hi0 = span ? clamp01(Math.max(span[0], span[1])) : Math.max(b, v);
  return { base: b, band: [Math.min(lo0, b), Math.max(hi0, b)], marker: still ? null : v };
}

/** What a screen reader hears. */
export function modWords(label: string, g: ModGeometry, still: boolean, value: number): string {
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  if (!g.band) return `${label}: modulation off, at ${pct(g.base)}`;
  const reach = `${pct(g.band[0])} to ${pct(g.band[1])}`;
  return still ? `${label}: modulated between ${reach}` : `${label}: modulated, now ${pct(clamp01(value))}, between ${reach}`;
}

/** An SVG path through samples (-1..1, one cycle) in a w by h box, top is +1. */
export function scopePath(points: ArrayLike<number>, w: number, h: number, pad = 2): string {
  const n = points.length;
  if (n === 0) return `M 0 ${h / 2} L ${w} ${h / 2}`;
  const y = (v: number) => pad + (1 - (Math.min(1, Math.max(-1, Number.isFinite(v) ? v : 0)) + 1) / 2) * (h - 2 * pad);
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : (i / (n - 1)) * w;
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y(points[i]!).toFixed(2)}`);
  }
  if (n === 1) parts.push(`L ${w} ${y(points[0]!).toFixed(2)}`);
  return parts.join(' ');
}

/* ---------- components ---------- */

export interface ModMeterProps {
  /** The control's name, e.g. "Filter drop". */
  label: string;
  /** The knob's own position, 0..1. */
  base: number;
  /** The modulated position now, 0..1. */
  value: number;
  /** Modulation is on. */
  on: boolean;
  /** Reach of the modulation (0..1 each). Default: base to value. */
  span?: readonly [number, number];
  /** Force still (no moving marker). Reduce Motion makes it still on its own. */
  still?: boolean;
  /** A short word after the strip, e.g. "2 LFOs". */
  caption?: string;
  /** The marker's colour (a CSS colour or token). */
  colour?: string;
}

export function ModMeter({ label, base, value, on, span, still, caption, colour }: ModMeterProps) {
  const { state } = useComfort();
  const calm = !!still || state.reduceMotion;
  const g = modGeometry(base, value, on, calm, span);
  const style = (colour ? { '--mod-colour': colour } : {}) as CSSProperties;
  return (
    <div className="mod-meter" role="meter" aria-label={`${label} modulation`} aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round((g.marker ?? g.base) * 100)} aria-valuetext={modWords(label, g, calm, value)}
      data-state={!on ? 'off' : calm ? 'still' : 'moving'} style={style}>
      <span className="mod-meter-track" aria-hidden="true">
        {g.band ? <span className="mod-meter-band" style={{ left: `${g.band[0] * 100}%`, width: `${(g.band[1] - g.band[0]) * 100}%` }} /> : null}
        <span className="mod-meter-base" style={{ left: `${g.base * 100}%` }} />
        {g.marker !== null ? <span className="mod-meter-marker" style={{ left: `${g.marker * 100}%` }} /> : null}
      </span>
      {caption ? <span className="mod-meter-cap">{caption}</span> : null}
    </div>
  );
}

export interface LfoScopeProps {
  /** What it shows, e.g. "LFO 1: sine". */
  label: string;
  /** One cycle of the shape, -1..1 (64 to 256 samples is plenty). */
  points: ArrayLike<number>;
  /** Where the cycle is now, 0..1; leave out for no dot. */
  phase?: number;
  /** Force still (no phase dot). Reduce Motion makes it still on its own. */
  still?: boolean;
  /** Dim it (the LFO is off). */
  off?: boolean;
  width?: number;
  height?: number;
  colour?: string;
}

export function LfoScope({ label, points, phase, still, off, width = 96, height = 32, colour }: LfoScopeProps) {
  const { state } = useComfort();
  const calm = !!still || state.reduceMotion;
  const n = points.length;
  let dot: { x: number; y: number } | null = null;
  if (!calm && !off && phase !== undefined && Number.isFinite(phase) && n > 0) {
    const p = ((phase % 1) + 1) % 1;
    const i = Math.min(n - 1, Math.round(p * (n - 1)));
    const v = Math.min(1, Math.max(-1, points[i] ?? 0));
    dot = { x: p * width, y: 2 + (1 - (v + 1) / 2) * (height - 4) };
  }
  const style = (colour ? { '--mod-colour': colour } : {}) as CSSProperties;
  return (
    <svg className="lfo-scope" role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} width={width} height={height}
      data-off={off || undefined} data-still={calm || undefined} style={style}>
      <line className="lfo-scope-mid" x1={0} x2={width} y1={height / 2} y2={height / 2} />
      <path className="lfo-scope-line" d={scopePath(points, width, height)} />
      {dot ? <circle className="lfo-scope-dot" cx={dot.x} cy={dot.y} r={2.5} /> : null}
    </svg>
  );
}
