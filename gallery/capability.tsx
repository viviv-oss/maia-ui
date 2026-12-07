// maia-ui gallery: capability tiers (full, lite, basic). New in maia-ui, 7 Dec 2026.
import type { CSSProperties } from 'react';
import { CapabilityControl, GlassCard, SectionHeading, pickCapability, useCapability, FULL_FEATURES, type CapabilityFeatures } from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const MONO: CSSProperties = { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)' };

// What the tier picker says for the devices friends have (pure: no need to own the phone to see it).
const SAMPLES: [string, Partial<CapabilityFeatures>][] = [
  ['This year’s laptop', { cores: 8, memory: 8 }],
  ['iPhone, Safari 15', { cssHas: false, cssColorMix: false, cssContainer: false, scrollTimeline: false, cores: 6 }],
  ['Android, Chrome 90, 2 GB', { cssHas: false, cssColorMix: false, memory: 2, cores: 8 }],
  ['Android Go, 1 GB', { memory: 1, cores: 4 }],
  ['No WebGL', { webgl: false, webgl2: false }],
];

export function CapabilitySection() {
  const { pick } = useCapability();
  const have = Object.entries(pick.features).filter(([, v]) => v === true).map(([k]) => k);
  const miss = Object.entries(pick.features).filter(([, v]) => v === false).map(([k]) => k);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Capability tiers" meta="capability-boot.js · useCapability · CapabilityControl · data-tier" />
      <p style={{ color: 'var(--ink-dim)', fontSize: 12, marginTop: 0 }}>
        Full, lite or basic, picked once at load so older phones get a page that works. Try <code>?lite=1</code> or{' '}
        <code>?tier=basic</code> on this page (it is saved; <code>?lite=0</code> goes back to auto).
      </p>
      <div style={{ maxWidth: 460 }}><CapabilityControl /></div>
      <p style={MONO}>tier {pick.tier} · auto {pick.auto} · still {pick.still ? 'on' : 'off'}{pick.why.length ? ` · ${pick.why.join(', ')}` : ''}</p>
      <p style={MONO}>has: {have.join(' ')}</p>
      <p style={MONO}>missing: {miss.length ? miss.join(' ') : 'nothing'}</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span data-tier-min="full" style={{ ...MONO, padding: '4px 10px', border: '1px solid var(--hairline)', borderRadius: 999 }}>data-tier-min=full (hidden on lite and basic)</span>
        <span data-tier-min="lite" style={{ ...MONO, padding: '4px 10px', border: '1px solid var(--hairline)', borderRadius: 999 }}>data-tier-min=lite (hidden on basic)</span>
      </div>
      <table style={{ ...MONO, marginTop: 12, borderCollapse: 'collapse' }}>
        <tbody>
          {SAMPLES.map(([name, f]) => {
            const p = pickCapability({ ...FULL_FEATURES, cores: null, memory: null, ...f });
            return <tr key={name}><td style={{ paddingRight: 16 }}>{name}</td><td style={{ paddingRight: 16 }}>{p.tier}</td><td>{p.why.join(', ')}</td></tr>;
          })}
        </tbody>
      </table>
    </GlassCard>
  );
}
