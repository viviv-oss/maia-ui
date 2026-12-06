// Gallery card for GlyphMark (new in maia-ui): three made-up glyphs in the three looks at 16, 22, 32 and 64 px, a
// spinning hub (still under Reduce Motion), and a TrackHeader with an icon. The tints are the theme's track palette.
import { useState, type CSSProperties } from 'react';
import { GLYPH_LOOKS, GlassCard, GlyphMark, PillButton, SectionHeading, TrackHeader, type GlyphPart } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const SAMPLES: { name: string; tint: string; parts: GlyphPart[] }[] = [
  { name: 'orbit', tint: 'var(--track-7)', parts: [{ el: 'circle', a: { cx: 24, cy: 24, r: 3.2 }, fill: true }, { el: 'ellipse', a: { cx: 24, cy: 24, rx: 15, ry: 6.5, transform: 'rotate(-32 24 24)' } }, { el: 'circle', a: { cx: 36.6, cy: 16.2, r: 2.6 }, fill: true }, { el: 'ellipse', a: { cx: 24, cy: 24, rx: 15, ry: 6.5, transform: 'rotate(32 24 24)' }, dim: 0.6, detail: true }] },
  { name: 'steps', tint: 'var(--track-4)', parts: [{ el: 'path', a: { d: 'M8 32 H14 V16 H22 V32 H28 V16 H34 V32 H40' } }, { el: 'rect', a: { x: 13, y: 35, width: 3, height: 3, rx: 0.5 }, fill: true, detail: true }] },
  { name: 'ring', tint: 'var(--track-10)', parts: [{ el: 'circle', a: { cx: 24, cy: 24, r: 4 }, fill: true }, { el: 'circle', a: { cx: 24, cy: 24, r: 10 } }, { el: 'circle', a: { cx: 24, cy: 24, r: 16 }, dim: 0.5, detail: true }] },
];
const SIZES = [16, 22, 32, 64];

export function GlyphSection() {
  const [spin, setSpin] = useState(true);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="GlyphMark" meta="tiny one-idea icons from shape data: line, duo, hub" />
      <div style={{ display: 'grid', gap: 12 }}>
        {GLYPH_LOOKS.map((look) => (
          <div key={look} style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <small style={{ width: 40, color: 'var(--ink-faint)' }}>{look}</small>
            {SAMPLES.map((s) => (
              <span key={s.name} style={{ display: 'inline-flex', alignItems: 'end', gap: 8 }}>
                {SIZES.map((z) => <GlyphMark key={z} parts={s.parts} size={z} look={look} tint={s.tint} spin={look === 'hub' && spin} />)}
              </span>
            ))}
          </div>
        ))}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <PillButton size="sm" pressed={spin} onClick={() => setSpin(!spin)}>Hub turns (still under Reduce Motion)</PillButton>
        </div>
        <div style={{ width: 220 }}>
          <TrackHeader label="Chords" detail="orbit · Thin pad" color="var(--track-7)" icon={<GlyphMark parts={SAMPLES[0]!.parts} size={16} tint="var(--track-7)" />} onMute={() => {}} onSolo={() => {}} />
        </div>
      </div>
    </GlassCard>
  );
}
