// Gallery card for AbSlots. Silent.
import { useState, type CSSProperties } from 'react';
import { AbSlots, GlassCard, SectionHeading } from '../../index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
export function AbSlotsSection() {
  const [count, setCount] = useState(2);
  const [active, setActive] = useState(0);
  const [note, setNote] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="AbSlots" meta="whole settings side by side: press to switch, shift-press to copy, + to add (up to 8)" />
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <AbSlots count={count} active={active} edited={[false, true]} matchDb={-0.4} onSwitch={setActive}
          onCopy={(i) => setNote(`Copied to ${'ABCDEFGH'[i]}`)} onAdd={() => { setCount(count + 1); setActive(count); }} />
        <AbSlots count={2} active={1} onSwitch={() => {}} compact />
        <span style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>{note}</span>
      </div>
    </GlassCard>
  );
}
