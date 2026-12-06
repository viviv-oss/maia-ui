// Gallery card for PianoRoll (new in maia-ui): notes on a pitch-by-time grid with a velocity lane; select or draw.
import { useState, type CSSProperties } from 'react';
import { GlassCard, PianoRoll, PillButton, SectionHeading, type RollNote } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const START: RollNote[] = [
  { t: 0, len: 1, pitch: 59, vel: 0.9 }, { t: 1, len: 0.5, pitch: 62, vel: 0.6 }, { t: 1.5, len: 0.5, pitch: 66, vel: 0.7 },
  { t: 2, len: 1.5, pitch: 64, vel: 0.85 }, { t: 3.5, len: 0.5, pitch: 61, vel: 0.5 }, { t: 4, len: 2, pitch: 59, vel: 0.8 },
  { t: 6, len: 0.25, pitch: 71, vel: 0.4 }, { t: 6.25, len: 0.25, pitch: 70, vel: 0.5 }, { t: 6.5, len: 1.5, pitch: 66, vel: 0.75 },
];

export function PianoRollSection() {
  const [notes, setNotes] = useState(START);
  const [draw, setDraw] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="PianoRoll" meta="notes on a grid, velocity under them; select or draw" />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <PillButton size="sm" pressed={draw} onClick={() => setDraw(!draw)}>Draw</PillButton>
        <PillButton size="sm" onClick={() => setNotes(START)}>Reset</PillButton>
        <span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>{notes.length} notes · Tab to a note: arrows move it, Shift resizes or jumps an octave, Alt changes velocity, Delete removes</span>
      </div>
      <div style={{ height: 300 }}>
        <PianoRoll label="Gallery clip" notes={notes} length={8} unitWidth={80} draw={draw} scale={[11, 1, 2, 4, 6, 7, 10]} onChange={setNotes} />
      </div>
    </GlassCard>
  );
}
