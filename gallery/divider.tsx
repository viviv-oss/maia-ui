// Gallery card for Divider (new in maia-ui): the three looks, the tones, and one restyled for another brand.
import { Divider, GlassCard, SectionHeading } from '../src/index';
import type { CSSProperties } from 'react';

const row: CSSProperties = { display: 'grid', gap: 6, padding: '14px 0' };
const brand = { '--divider-light': '#ff7ad9', '--divider-line': 'rgba(255, 122, 217, 0.22)', '--divider-thickness': '2px', '--divider-glow': '10px', '--divider-spread': '30%' } as CSSProperties;

const accents = { '--divider-light': 'var(--accent)', '--divider-light-2': 'var(--accent-2)' } as CSSProperties;

export function DividerSection() {
  return (
    <section>
      <SectionHeading title="Divider" meta="Move the pointer along a line: its light follows, and fades as you leave" />
      <GlassCard>
        <div style={row}><span className="muted">Spotlight (default)</span><Divider /></div>
        <div style={row}><span className="muted">Lean</span><Divider look="lean" /></div>
        <div style={row}><span className="muted">Bead</span><Divider look="bead" /></div>
        <div style={row}><span className="muted">Needs a look (tone="attention")</span><Divider tone="attention" /></div>
        <div style={row}><span className="muted">Restyled for another brand (variables only)</span><Divider style={brand} /></div>
        <div style={row}><span className="muted">A theme with two accents, melded</span><Divider style={accents} /></div>
      </GlassCard>
    </section>
  );
}
