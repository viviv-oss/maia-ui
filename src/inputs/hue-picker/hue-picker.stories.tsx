// maia-ui gallery card for HuePicker (17 Dec 2026, for Rakar's module colours): a made-up rack of three effects, each
// coloured by its place until a swatch is picked.
import { type CSSProperties, useState } from 'react';
import { GlassCard, SectionHeading, VIVIV_HUES } from '../../index';
import { HuePicker } from './HuePicker';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const HUES = [...VIVIV_HUES, ...VIVIV_HUES.map((h, i) => `color-mix(in srgb, ${h} 50%, ${VIVIV_HUES[(i + 1) % VIVIV_HUES.length]})`)];

export function HuePickerSection() {
  const [picked, setPicked] = useState([-1, 2, -1]);
  const names = ['Tamer', 'Shaper', 'Clipper'];
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="HuePicker" meta="Colour-code a module: Auto (by position) or one of the palette" />
      <div style={{ display: 'grid', gap: 10 }}>
        {names.map((n, i) => (
          <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ inlineSize: 72, color: HUES[picked[i]! >= 0 ? picked[i]! : i] }}>{n}</span>
            <HuePicker label={`Colour of ${n}`} colors={HUES} value={picked[i]!} auto="By Position" autoColor={HUES[i]}
              onChange={(h) => setPicked((p) => p.map((x, j) => (j === i ? h : x)))} />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
