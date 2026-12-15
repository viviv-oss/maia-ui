// Skeleton is new in maia-ui (15 Dec 2026).
// Gallery card for Skeleton: a loading placeholder. Pick how many lines, and swap between loading and loaded.
import { useState, type CSSProperties } from 'react';
import { GlassCard, PillButton, SectionHeading, Segmented, Skeleton } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ROWS = ['1', '3', '5', '8'] as const;

export function SkeletonSection() {
  const [rows, setRows] = useState<string>('3'), [loaded, setLoaded] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Skeleton" meta="a loading placeholder: narrowing hairline lines, a holo shimmer, still under reduced motion" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Lines" value={rows} options={ROWS.map((v) => ({ value: v, label: v }))} onChange={(v) => setRows(v)} />
        <PillButton onClick={() => setLoaded((x) => !x)}>{loaded ? 'Load again' : 'Finish loading'}</PillButton>
      </div>
      <div style={{ maxWidth: 420 }}>
        {loaded
          ? <p style={{ margin: 0, color: 'var(--ink-dim)' }}>Recent files arrived. The panel header never moved.</p>
          : <Skeleton rows={Number(rows)} label="Loading recent files" />}
      </div>
    </GlassCard>
  );
}
