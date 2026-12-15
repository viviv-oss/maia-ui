// Gallery card for Island (new in maia-ui, 15 Dec 2026): the Dynamic Island header, shown in the card rather than fixed.
import { useState, type CSSProperties } from 'react';
import { GlassCard, Island, PillButton, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const SECTIONS = [{ t: 'Senior Systems Engineer', c: '#8fb3ff' }, { t: 'Creative Technologist', c: '#8affc1' }, { t: 'Say hello', c: '#ff9d8a' }];

export function IslandSection() {
  const [i, setI] = useState(0), [v, setV] = useState('a');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Island" meta="a Dynamic Island header: a resting pill with a live line that grows into the links and view controls" />
      <div style={{ position: 'relative', height: 280, borderRadius: 12, border: '1px dashed var(--hairline)', overflow: 'hidden' }}>
        <Island className="island-demo" glyph={<b style={{ fontSize: 11 }}>SV</b>} label="Menu: links and view" status={SECTIONS[i].t} dot={SECTIONS[i].c}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <PillButton size="sm">Email</PillButton><PillButton size="sm">Résumé</PillButton>
            <Segmented label="Version" value={v} onChange={setV} options={[{ value: 'a', label: 'Backdrop' }, { value: 'b', label: 'litil is the page' }]} />
          </div>
        </Island>
        <div style={{ position: 'absolute', bottom: 12, left: 12 }}><PillButton size="sm" onClick={() => setI((x) => (x + 1) % SECTIONS.length)}>Scroll to the next section</PillButton></div>
      </div>
      <style>{'.island-demo { position: absolute; }'}</style>
    </GlassCard>
  );
}
