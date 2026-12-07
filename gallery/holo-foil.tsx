// Gallery card for HoloFoil (new in maia-ui): an opt-in holo foil surface that follows the pointer.
import { useState, type CSSProperties } from 'react';
import { GlassCard, HoloFoil, SectionHeading, Toggle } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const TILE: CSSProperties = { padding: 18, minHeight: 130, borderRadius: 16, background: 'linear-gradient(160deg, #15151f, #0b0b12)', border: '1px solid var(--hairline)' };

export function HoloFoilSection() {
  const [on, setOn] = useState(true), [shader, setShader] = useState(true), [strength, setStrength] = useState(0.55);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Holo foil" meta="HoloFoil" />
      <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '0 0 12px' }}>
        Move the pointer (or drag a finger, or Tab in) across a card: the foil slides, a glare follows and the card leans a little. Reduce Motion and Performance
        mode show one still foil. It is opt-in: wrap only the surfaces that should shine.
      </p>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <Toggle label="Foil" checked={on} onChange={setOn} />
        <Toggle label="Shader" checked={shader} onChange={setShader} />
        <label style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Strength <input type="range" min={0} max={1} step={0.05} value={strength} onChange={(e) => setStrength(+e.target.value)} aria-label="Foil strength" /></label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        {['Voice Queue', 'Last Fingerprint', 'Deploys'].map((t) => (
          <HoloFoil key={t} enabled={on} shader={shader} strength={strength} style={TILE} tabIndex={0} aria-label={t}>
            <b style={{ fontSize: 14 }}>{t}</b>
            <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '6px 0 0' }}>A card with a foil.</p>
          </HoloFoil>
        ))}
      </div>
    </GlassCard>
  );
}
