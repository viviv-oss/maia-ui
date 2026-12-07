// Gallery card for ScaleKeys (new in maia-ui): a small playable keyboard with a scale overlay, a tonic ring and the
// tones of a chord dotted. Press keys (or Tab to one and hold Enter); pick a scale to see the overlay move.
import { useState, type CSSProperties } from 'react';
import { GlassCard, ScaleKeys, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const SCALES = {
  'A minor': { tonic: 9, pcs: [9, 11, 0, 2, 4, 5, 7], chord: [9, 0, 4] },
  'B harmonic minor': { tonic: 11, pcs: [11, 1, 2, 4, 6, 7, 10], chord: [11, 2, 6] },
  'D Dorian': { tonic: 2, pcs: [2, 4, 5, 7, 9, 11, 0], chord: [2, 5, 9, 0] },
} as const;
type Name = keyof typeof SCALES;

export function ScaleKeysSection() {
  const [name, setName] = useState<Name>('A minor');
  const [held, setHeld] = useState<ReadonlySet<number>>(new Set());
  const s = SCALES[name];
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ScaleKeys" meta="a playable keyboard with the scale on its keys" />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <Segmented label="Scale" value={name} options={(Object.keys(SCALES) as Name[]).map((n) => ({ value: n, label: n }))} onChange={(v) => setName(v as Name)} />
        <span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Held: {[...held].join(', ') || 'none'} · tinted keys are in the scale, the ring is the tonic, dots are the chord</span>
      </div>
      <ScaleKeys label="Gallery keys" low={48} high={72} held={held} scale={s.pcs} tonic={s.tonic} chord={s.chord} names="scale"
        onDown={(n) => setHeld((h) => new Set(h).add(n))}
        onUp={(n) => setHeld((h) => { const x = new Set(h); x.delete(n); return x; })} />
    </GlassCard>
  );
}
