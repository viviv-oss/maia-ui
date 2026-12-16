// Gallery card for TileGrid (new in maia-ui): a grid of tiles to pick one from, one tab stop, arrows across and down.
import { useState, type CSSProperties } from 'react';
import { Badge, GlassCard, HScroll, SectionHeading, TileGrid } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ITEMS = [
  { id: 'a', name: 'Glass bell', kind: 'Engine', line: 'Four operators, eight algorithms.' },
  { id: 'b', name: 'Tape echo', kind: 'Effect', line: 'A warbling delay with wear.' },
  { id: 'c', name: 'Grain cloud', kind: 'Engine', line: 'Short grains from any sound.' },
  { id: 'd', name: 'Looper', kind: 'Tool', line: 'Four to eight loop tracks.' },
  { id: 'e', name: 'Ladder', kind: 'Effect', line: 'A resonant low-pass, 6 to 24 dB.' },
];

export function TileGridSection() {
  const [v, setV] = useState<string | null>('b');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="TileGrid" meta="pick one tile; Tab in, arrows across and down, Return picks" />
      <TileGrid label="Gallery tiles" items={ITEMS} itemKey={(x) => x.id} itemLabel={(x) => `${x.name}, ${x.kind}`} value={v} onPick={setV} minWidth={180}
        render={(x) => (
          <div style={{ padding: 14, display: 'grid', gap: 6 }}>
            <Badge tone={x.kind === 'Engine' ? 'info' : 'neutral'}>{x.kind}</Badge>
            <strong style={{ color: 'var(--ink)' }}>{x.name}</strong>
            <span style={{ color: 'var(--ink-dim)', fontSize: 12 }}>{x.line}</span>
          </div>
        )} />
      <p style={{ color: 'var(--ink-faint)', fontSize: 12, marginTop: 10 }}>Picked: {v ?? 'none'}</p>
      <SectionHeading title="TileGrid row" meta="one row in an HScroll: swipe, or the arrows" />
      <HScroll label="Gallery tiles, one row">
        <TileGrid row label="Gallery tiles in a row" items={ITEMS} itemKey={(x) => x.id} itemLabel={(x) => x.name} value={v} onPick={setV} minWidth={140}
          render={(x) => <div style={{ padding: 12 }}><strong style={{ color: 'var(--ink)' }}>{x.name}</strong></div>} />
      </HScroll>
    </GlassCard>
  );
}
