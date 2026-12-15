// Gallery card for ScrubIndex (new in maia-ui, 15 Dec 2026): the rail sits in the card here rather than on the screen's edge.
import { useState, type CSSProperties } from 'react';
import { GlassCard, ScrubIndex, SectionHeading } from '../src/index';

const ITEMS = [
  { id: 'main', mark: 'a1f0', label: 'main' }, { id: 'fork', mark: '7c1e', label: 'The fork' }, { id: 'systems', mark: '4a9d', label: 'Systems' },
  { id: 'creative', mark: '2d3f', label: 'Creative' }, { id: 'merge', mark: '9b12', label: 'The merge' }, { id: 'hello', mark: 'e0c4', label: 'Say hello' },
];
const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function ScrubIndexSection() {
  const [cur, setCur] = useState('systems');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ScrubIndex" meta="a contacts-style A to Z rail for long pages: press a mark, or drag along it" />
      <div style={{ position: 'relative', height: 220, display: 'grid', placeItems: 'center', border: '1px dashed var(--hairline)', borderRadius: 12 }}>
        <p style={{ margin: 0, color: 'var(--ink-dim)' }}>In view: <strong style={{ color: 'var(--ink)' }}>{ITEMS.find((x) => x.id === cur)?.label}</strong></p>
        <ScrubIndex items={ITEMS} current={cur} onJump={setCur} className="scrub-demo" />
      </div>
      <style>{'.scrub-demo { position: absolute; top: 50%; right: 8px; }'}</style>
    </GlassCard>
  );
}
