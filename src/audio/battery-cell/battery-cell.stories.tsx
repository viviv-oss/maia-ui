// maia-ui gallery card for BatteryCell, RailScope and FilterCurve (16 Dec 2026, for ozo's satas): a made-up sagging
// supply. A plucked note loads the battery, the rail dips, the wave flattens against it; a plain one-pole-style low
// pass for the curve, its two sides drifting apart. Textbook shapes, nothing makes sound.
import { useCallback, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Slider, Toggle, vivivHue } from '../../index';
import { BatteryCell } from './BatteryCell';
import { FilterCurve } from '../filter-curve/FilterCurve';
import { RailScope, type RailFrame } from '../rail-scope/RailScope';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginBottom: 10 };

/** The rail now: full, dipping by `sag` with each pluck (every 1.6 s) and creeping back. */
const railAt = (t: number, charge: number, sag: number) => Math.max(0.15, charge - sag * 0.5 * Math.exp(-(t % 1.6) * 2.5));

export function SupplySection() {
  const [charge, setCharge] = useState(0.9);
  const [sag, setSag] = useState(0.6);
  const [drift, setDrift] = useState(true);
  const rail = useCallback(() => railAt(performance.now() / 1000, charge, sag), [charge, sag]);
  const frame = useCallback((): RailFrame => {
    const t = performance.now() / 1000, r = railAt(t, charge, sag), n = 256;
    const input = new Float32Array(n), left = new Float32Array(n), right = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = 1.4 * Math.sin((2 * Math.PI * 2 * i) / n);
      input[i] = x / 1.4;
      left[i] = r * Math.tanh(x / r) * 0.95;
      right[i] = r * Math.tanh((x * 0.97) / r) * 0.93;
    }
    return { input, left, right };
  }, [charge, sag]);
  const lp = (fc: number) => (hz: number) => -10 * Math.log10(1 + (hz / fc) ** 8);
  const t = performance.now() / 1000;
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="BatteryCell, RailScope, FilterCurve" meta="A supply that sags under load, the output against its rails, and a small response" />
      <div style={ROW}>
        <BatteryCell charge={charge} rail={railAt(t, charge, sag)} />
        <BatteryCell charge={charge} rail={railAt(t, charge, sag)} flat length={60} thickness={16} />
        <BatteryCell charge={0.35} rail={0.3} length={56} thickness={20} />
        <BatteryCell charge={0.15} rail={0.15} length={56} thickness={20} />
        <RailScope label="Scope: the output against the rails" frame={frame} rail={rail} style={{ width: 320, height: 120 }} colors={[vivivHue(0), vivivHue(3)]} />
        <FilterCurve label="Low pass at 1 kHz" style={{ width: 220, height: 90 }} lines={[
          { db: lp(1000), color: vivivHue(0) },
          ...(drift ? [{ db: lp(1150), color: vivivHue(3), alpha: 0.8, fill: false }] : []),
        ]} />
      </div>
      <div style={ROW}>
        <div style={{ width: 180 }}><Slider label="Charge" value={charge} min={0.2} max={1} step={0.01} display={`${Math.round(charge * 100)} %`} defaultValue={0.9} onChange={setCharge} /></div>
        <div style={{ width: 180 }}><Slider label="Sag" value={sag} min={0} max={1} step={0.01} display={sag.toFixed(2)} defaultValue={0.6} onChange={setSag} /></div>
        <Toggle label="Sides drift apart" checked={drift} onChange={setDrift} />
      </div>
    </GlassCard>
  );
}
