// maia-ui gallery card for SpectrumBars, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { SpectrumBars, GlassCard, SectionHeading } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function SpectrumBarsSection() {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 60); return () => clearInterval(id); }, []);
  const levels = Array.from({ length: 10 }, (_, i) => 0.2 + 0.7 * Math.abs(Math.sin(t / 7 + i * 0.6)) * (1 - i / 14));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SpectrumBars" meta="CSS bars from an analyser (bandLevels), idle state" />
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <SpectrumBars levels={levels} label="Moving level" />
        <SpectrumBars levels={levels} height={28} />
        <SpectrumBars levels={[]} count={10} active={false} />
      </div>
    </GlassCard>
  );
}
