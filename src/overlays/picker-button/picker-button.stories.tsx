// maia-ui gallery card for PickerButton (new, 17 Dec 2026). main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { GlassCard, Note, PillButton, PickerButton, SectionHeading } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROOMS = ['Deep and dubby', 'Garage nights', 'Slow tide', 'Pixel pop', 'Night shift', 'A station with a very long name indeed'];

export function PickerButtonSection() {
  const [room, setRoom] = useState(ROOMS[0]!);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="PickerButton" meta="a Select-shaped trigger that opens a panel; Escape or a press outside closes it" />
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ width: 160 }}>
          <PickerButton value={room} label={`Room: ${room}. Open the rooms.`} panelLabel="Pick a room" width={320}>
            {(close) => (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, padding: 12 }}>
                {ROOMS.map((r) => <PillButton key={r} pressed={r === room} onClick={() => { setRoom(r); close(); }}>{r}</PillButton>)}
              </div>
            )}
          </PickerButton>
        </span>
      </div>
      <Note>For a choice that needs room (a grid, a search). A short list of words is a Select; a menu of actions is a Dropdown.</Note>
    </GlassCard>
  );
}
