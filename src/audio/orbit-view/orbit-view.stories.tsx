// maia-ui gallery card for OrbitView, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useCallback, useState, type CSSProperties } from 'react';
import { OrbitView, Toggle, type OrbitDot, GlassCard, SectionHeading } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 };

export function OrbitViewSection() {
  // Three voices on sine paths around the listener; the view polls them every frame (still: once per change).
  const [still, setStill] = useState(false);
  const dots = useCallback((): OrbitDot[] => {
    const t = performance.now() / 1000;
    return [
      { id: 'lead', label: 'lead', x: Math.sin(t * 0.7), z: Math.cos(t * 0.7) * 0.8, y: Math.sin(t * 1.3) },
      { id: 'pad', label: 'pad', x: Math.sin(t * 0.4 + 2) * 0.6, z: Math.cos(t * 0.4 + 2) * 0.6 },
      { id: 'bass', label: 'bass', x: Math.sin(t * 1.1 + 4) * 0.3, z: 0.5 + Math.cos(t * 1.1 + 4) * 0.3, y: -0.6 },
    ];
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="OrbitView" meta="voices around the listener, from above; front is up; Reduce Motion holds it still" />
      <div style={{ ...ROW, gap: 22, marginTop: 12, alignItems: 'flex-start' }}>
        <OrbitView label="Space" dots={dots} still={still} />
        <OrbitView label="Space (small)" dots={dots} still={still} size={72} caption="Equal-power fallback: CPU high" />
        <div style={{ minWidth: 200 }}><Toggle label="Still" description="Draw once, no animation loop" checked={still} onChange={setStill} /></div>
      </div>
    </GlassCard>
  );
}
