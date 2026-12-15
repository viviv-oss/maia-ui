// Gallery card for Caption (new in maia-ui): a subtitle over a picture. Pick a line, replay the reveal, try it whole, and
// flip the two kept options (they are the page's own: they stay after a reload).
import { useState, type CSSProperties } from 'react';
import { Caption, CaptionOptions, GlassCard, PillButton, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const LINES = {
  Costs: 'Every set starts with the same 21.2 KB first load; picking one adds 2.2 KB to 18.5 KB more.',
  Frame: 'The slowest stage, Afterimage 2, takes 17.4 ms a frame at 60 fps.',
  Story: 'The elves load the sleigh while the reindeer wait by the door.',
} as const;
type Name = keyof typeof LINES;
/** A busy, bright picture to sit on: the caption has to read over anything. */
const PICTURE: CSSProperties = {
  position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', minHeight: 260, padding: 16, borderRadius: 12, overflow: 'hidden',
  background: 'repeating-linear-gradient(45deg, #f4f1e8 0 14px, #d94d6a 14px 28px, #2a6bd9 28px 42px, #f8d24a 42px 56px)',
};

export function CaptionSection() {
  const [name, setName] = useState<Name>('Costs'), [whole, setWhole] = useState(false), [n, setN] = useState(0);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Caption" meta="a subtitle over a picture: glass, a spectrum edge, numbers in chips, words drifting in" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Line" value={name} options={(Object.keys(LINES) as Name[]).map((v) => ({ value: v, label: v }))} onChange={(v) => setName(v as Name)} />
        <Segmented label="Reveal" value={whole ? 'whole' : 'words'} options={[{ value: 'words', label: 'Word by word' }, { value: 'whole', label: 'Whole' }]} onChange={(v) => setWhole(v === 'whole')} />
        <PillButton onClick={() => setN((x) => x + 1)}>Replay</PillButton>
      </div>
      <div style={PICTURE}><Caption key={`${name}${n}`} text={LINES[name]} reveal={whole ? 'whole' : 'words'} /></div>
      <div style={{ marginTop: 12 }}><CaptionOptions /></div>
    </GlassCard>
  );
}
