// Gallery card for LiveInputBadge (new in maia-ui): the privacy light while a mic, line, tab or system sound is live.
import { useState, type CSSProperties } from 'react';
import { GlassCard, LiveInputBadge, PillButton, SectionHeading, type LiveInput } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ALL: readonly LiveInput[] = [
  { id: 'mic', kind: 'mic', label: 'Microphone' },
  { id: 'tab', kind: 'tab', label: 'Tab audio' },
  { id: 'bus', kind: 'bus', label: 'Master bus' },
];

export function LiveInputSection() {
  const [on, setOn] = useState<string[]>(['mic']);
  const live = ALL.filter((i) => on.includes(i.id));
  const flip = (id: string) => setOn((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="LiveInputBadge" meta="red while a mic, line, tab or system sound is live; Stop per input; still under Reduce Motion" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {ALL.map((i) => <PillButton key={i.id} size="sm" pressed={on.includes(i.id)} onClick={() => flip(i.id)}>{i.label}</PillButton>)}
      </div>
      <LiveInputBadge inputs={live} onStop={(id) => setOn((s) => s.filter((x) => x !== id))} idle="Nothing is listening." />
    </GlassCard>
  );
}
