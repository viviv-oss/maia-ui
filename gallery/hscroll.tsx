// HScroll is new in maia-ui (15 Dec 2026). Gallery card: a strip of cards with arrows only where content is hidden.
// Change how many cards there are: with a few, nothing is hidden and no arrow shows.
import { useState, type CSSProperties } from 'react';
import { GlassCard, HScroll, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const TILE: CSSProperties = {
  width: 160, height: 96, display: 'grid', placeItems: 'center', boxSizing: 'border-box',
  border: '1px solid var(--hairline)', borderRadius: 'var(--radius-card)', color: 'var(--ink-dim)', fontSize: 'var(--control-text)',
};
const COUNTS = { Few: 3, Many: 14 } as const;
type Count = keyof typeof COUNTS;

export function HScrollSection() {
  const [count, setCount] = useState<Count>('Many');
  const [step, setStep] = useState('0.85');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="HScroll" meta="a horizontal strip: edge fades and arrows only where content is hidden" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Cards" value={count} options={(Object.keys(COUNTS) as Count[]).map((v) => ({ value: v, label: v }))} onChange={(v) => setCount(v as Count)} />
        <Segmented label="Arrow step" value={step} options={[{ value: '0.5', label: 'Half' }, { value: '0.85', label: 'Most' }, { value: '1', label: 'Page' }]} onChange={setStep} />
      </div>
      <HScroll label="Example cards" step={Number(step)}>
        {Array.from({ length: COUNTS[count] }, (_, i) => <div key={i} style={TILE}>Card {i + 1}</div>)}
      </HScroll>
    </GlassCard>
  );
}
