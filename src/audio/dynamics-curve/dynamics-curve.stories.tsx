// maia-ui gallery card for DynamicsCurve (17 Dec 2026, for Viviv Audio's Level, Voxov and Limil): plain textbook curves
// (a soft-knee compressor at a few ratios, a gate's downward expansion, a brickwall limiter), at rest and at each size.
// The live version, with a dot riding it, is on the GainHistory card. Nothing makes sound.
import { useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Slider, VIVIV_HUES } from '../../index';
import { DynamicsCurve, type DynamicsFn } from './DynamicsCurve';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14, marginBottom: 10 };
const CELL: CSSProperties = { display: 'grid', justifyItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--ink-dim)' };

const comp = (thr: number, ratio: number, knee: number): DynamicsFn => (x) => {
  const over = x - thr, slope = 1 - 1 / ratio;
  if (over <= -knee / 2) return x;
  if (over < knee / 2) return x - (slope * (over + knee / 2) ** 2) / (2 * knee);
  return x - slope * over;
};

export function DynamicsCurveSection() {
  const [thr, setThr] = useState(-24);
  const shapes = useMemo(() => [
    { name: 'Gentle 2:1', fn: comp(thr, 2, 12) },
    { name: '4:1', fn: comp(thr, 4, 6) },
    { name: 'Hard 10:1', fn: comp(thr, 10, 0) },
    { name: 'Gate', fn: (x: number) => (x < thr ? thr + (x - thr) * 3 : x) },
    { name: 'Limiter', fn: (x: number) => Math.min(x, -1) },
  ], [thr]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="DynamicsCurve" meta="A dynamics processor's static curve on dB axes; 64 to 240 px" />
      <div style={ROW}>
        {shapes.map((s, i) => (
          <div key={s.name} style={CELL}>
            <DynamicsCurve label={`${s.name} curve`} curve={s.fn} point={-12} threshold={thr} size={96} color={VIVIV_HUES[i % VIVIV_HUES.length]} />
            <span>{s.name}</span>
          </div>
        ))}
      </div>
      <div style={{ width: 200 }}><Slider label="Threshold" value={thr} min={-60} max={0} step={0.5} display={`${thr.toFixed(1)} dB`} defaultValue={-24} onChange={setThr} /></div>
    </GlassCard>
  );
}
