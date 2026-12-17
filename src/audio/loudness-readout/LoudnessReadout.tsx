// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// maia-ui LoudnessReadout (17 Dec 2026, for ozo's Limil mastering limiter). A mastering meter's readouts in one strip:
// momentary, short-term and integrated loudness (LUFS, ITU-R BS.1770) and the highest true peak (dBTP), over a scale
// that shows short-term as a bar, momentary as a tick, integrated as a marker and an optional target as a line, with
// how far integrated is from the target. Read-only, except an optional Reset for the integrated and the peak.
import type { CSSProperties } from 'react';
import { RestoreIcon } from '../../components/Icons';

/** "-14.2" (one decimal), or an en dash when there is nothing to read (under -70, -inf, NaN). */
export function lufsText(v: number): string {
  return Number.isFinite(v) && v > -70 ? v.toFixed(1) : '–';
}

/** Where a loudness sits on a scale from `floor` to `top` (0..1, clamped; 0 when there is nothing to read). */
export function lufsPos(v: number, floor = -36, top = 0): number {
  if (!Number.isFinite(v) || top <= floor) return 0;
  return Math.min(1, Math.max(0, (v - floor) / (top - floor)));
}

/** Integrated against a target: "+0.8 LU", "-2.1 LU", "on target" within 0.25 LU, or '' with nothing to compare. */
export function targetText(integrated: number, target?: number): string {
  if (target === undefined || !Number.isFinite(integrated) || integrated <= -70) return '';
  const d = integrated - target;
  if (Math.abs(d) < 0.25) return 'on target';
  return `${d > 0 ? '+' : ''}${d.toFixed(1)} LU`;
}

export interface LoudnessReadoutProps {
  momentary: number;
  shortTerm: number;
  integrated: number;
  /** The highest true peak since the last reset (dBTP). */
  truePeak?: number;
  /** The true peak that counts as over (the limiter's ceiling): the peak turns warm above it. */
  ceiling?: number;
  /** The loudness aimed at (LUFS), drawn as a line, with integrated's distance from it. */
  target?: number;
  /** The scale's ends (LUFS). Default -36 and 0. */
  floor?: number;
  top?: number;
  /** Reset the integrated loudness and the peak. */
  onReset?: () => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Momentary, short-term and integrated loudness and the true peak, over a scale. */
export function LoudnessReadout(p: LoudnessReadoutProps) {
  const floor = p.floor ?? -36, top = p.top ?? 0;
  const pct = (v: number) => `${lufsPos(v, floor, top) * 100}%`;
  const over = p.truePeak !== undefined && p.ceiling !== undefined && Number.isFinite(p.truePeak) && p.truePeak > p.ceiling + 0.05;
  const delta = targetText(p.integrated, p.target);
  const has = (v: number) => Number.isFinite(v) && v > -70;
  return (
    <section className={`loudness-readout${p.className ? ` ${p.className}` : ''}`} aria-label={p.label ?? 'Loudness'} style={p.style}>
      <div className="loudness-readout-scale" role="meter" aria-label="Short-term loudness" aria-valuemin={floor} aria-valuemax={top}
        aria-valuenow={has(p.shortTerm) ? Math.round(p.shortTerm * 10) / 10 : floor} aria-valuetext={`${lufsText(p.shortTerm)} LUFS`}>
        <span className="loudness-readout-bar" style={{ width: has(p.shortTerm) ? pct(p.shortTerm) : '0%' }} />
        {has(p.momentary) ? <span className="loudness-readout-tick" style={{ left: pct(p.momentary) }} /> : null}
        {has(p.integrated) ? <span className="loudness-readout-mark" style={{ left: pct(p.integrated) }} /> : null}
        {p.target !== undefined ? <span className="loudness-readout-target" style={{ left: pct(p.target) }} title={`Target ${p.target} LUFS`} /> : null}
      </div>
      <dl className="loudness-readout-nums">
        <div><dt>Momentary</dt><dd>{lufsText(p.momentary)}</dd></div>
        <div><dt>Short-Term</dt><dd>{lufsText(p.shortTerm)}</dd></div>
        <div data-main=""><dt>Integrated</dt><dd>{lufsText(p.integrated)} <small>LUFS</small>{delta ? <em>{delta}</em> : null}</dd></div>
        {p.truePeak !== undefined ? (
          <div data-over={over ? '' : undefined}><dt>True Peak</dt><dd>{Number.isFinite(p.truePeak) && p.truePeak > -70 ? p.truePeak.toFixed(1) : '–'} <small>dBTP</small></dd></div>
        ) : null}
      </dl>
      {p.onReset ? (
        <button type="button" className="loudness-readout-reset" onClick={p.onReset} aria-label="Reset the integrated loudness and the true peak">
          <RestoreIcon />
        </button>
      ) : null}
    </section>
  );
}
