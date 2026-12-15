// maia-ui gallery card for LevelMeter, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { LevelMeter, GlassCard, SectionHeading } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function LevelMeterSection() {
  // A made-up signal so the meter moves: a slow swell with a little flutter (no audio here).
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 80); return () => clearInterval(id); }, []);
  const rms = 0.05 + 0.25 * (0.5 + 0.5 * Math.sin(t / 9)) * (0.85 + 0.15 * Math.sin(t * 1.7));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="LevelMeter" meta="dBFS bar, peak tick, readout" />
      <div style={{ display: 'grid', gap: 10, maxWidth: 360 }}>
        <LevelMeter label="Moving level" level={rms} peak={Math.min(1, rms * 2)} />
        <LevelMeter label="Quiet" level={0.01} />
        <LevelMeter label="Hot" level={0.6} peak={0.95} />
        <LevelMeter label="Silent" level={0} />
        <LevelMeter label="No readout" level={0.2} showValue={false} />
      </div>
    </GlassCard>
  );
}
