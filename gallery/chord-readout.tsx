// Gallery card for ChordReadout and KeyConfidence (new in maia-ui): the name of what is played, big, its notes and fit,
// and a key guess with a three-step meter. Pick an example to see each state.
import { useState, type CSSProperties } from 'react';
import { ChordReadout, GlassCard, KeyConfidence, ScaleKeys, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const EXAMPLES = {
  Dm: { chord: 'Dm', notes: ['D', 'F', 'A'], detail: 'minor triad', fit: 'in', held: [62, 65, 69], key: 'D minor', c: 0.8 },
  'C/E': { chord: 'C/E', notes: ['E', 'G', 'C'], detail: 'major triad, first inversion', fit: 'in', held: [64, 67, 72], key: 'C major', c: 0.5 },
  'Bm7b5': { chord: 'Bm7b5', notes: ['B', 'D', 'F', 'A'], detail: 'half-diminished seventh', fit: 'partly', held: [59, 62, 65, 69], key: 'A minor', c: 0.2 },
  Fifth: { chord: 'D + A', notes: ['D', 'A'], detail: 'perfect fifth', fit: null, held: [62, 69], key: '', c: 0 },
  None: { chord: '', notes: [], detail: '', fit: null, held: [], key: '', c: 0 },
} as const;
type Name = keyof typeof EXAMPLES;

export function ChordReadoutSection() {
  const [name, setName] = useState<Name>('Dm');
  const e = EXAMPLES[name];
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ChordReadout" meta="what is played, named big, and a key guess with how sure it is" />
      <Segmented label="Example" value={name} options={(Object.keys(EXAMPLES) as Name[]).map((n) => ({ value: n, label: n }))} onChange={(v) => setName(v as Name)} />
      <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
        <KeyConfidence label="You're in" name={e.key} confidence={e.c} />
        <ChordReadout chord={e.chord} notes={e.notes} detail={e.detail} fit={e.fit} also={name === 'Dm' ? ['F6/D'] : undefined} />
        <ScaleKeys label="Held keys" low={57} high={76} held={new Set(e.held)} names="c" />
        <ChordReadout size="md" chord={e.chord} notes={e.notes} />
      </div>
    </GlassCard>
  );
}
