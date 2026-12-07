// Gallery card for CodeField (new in maia-ui): a masked numeric code box.
import { useState, type CSSProperties } from 'react';
import { CodeField, GlassCard, SectionHeading } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function CodeFieldSection() {
  const [a, setA] = useState(''), [b, setB] = useState('12');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Code field" meta="CodeField" />
      <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '0 0 12px' }}>A short numeric code in one masked box: digits only, dots until Show, Return with a full code submits.</p>
      <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
        <CodeField label="Guest code" value={a} onChange={setA} />
        <CodeField label="Six digits" value={b} onChange={setB} length={6} revealed />
      </div>
    </GlassCard>
  );
}
