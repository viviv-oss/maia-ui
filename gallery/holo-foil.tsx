// Gallery card for HoloFoil (new in maia-ui): an opt-in holo foil surface that follows the pointer.
import { useState, type CSSProperties } from 'react';
import { FoilControls, GlassCard, HoloFoil, SectionHeading, createFoilStore, foilProps, useFoilSettings } from '../src/index';

const store = createFoilStore(null, 'gallery.foil');

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const TILE: CSSProperties = { padding: 18, minHeight: 130, borderRadius: 16, background: 'linear-gradient(160deg, #15151f, #0b0b12)', border: '1px solid var(--hairline)' };

export function HoloFoilSection() {
  const f = useFoilSettings(store);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Holo foil" meta="HoloFoil, FoilControls" />
      <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '0 0 12px' }}>
        Move the pointer (or drag a finger, or Tab in) across a card: the foil slides, a glare follows and the card leans a little. Reduce Motion and Performance
        mode show one still foil. Tune it below.
      </p>
      <div style={{ maxWidth: 360, marginBottom: 12 }}><FoilControls value={f} onChange={store.set} onReset={store.reset} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        {['Voice Queue', 'Last Fingerprint', 'Deploys'].map((t) => (
          <HoloFoil key={t} {...foilProps(f)} hue={f.hue} speed={f.speed} style={TILE} tabIndex={0} aria-label={t}>
            <b style={{ fontSize: 14 }}>{t}</b>
            <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '6px 0 0' }}>A card with a foil.</p>
          </HoloFoil>
        ))}
      </div>
    </GlassCard>
  );
}
