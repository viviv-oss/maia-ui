// Gallery card for Dial and DialField, and the large settings window that grows out of the middle.
import { useState, type CSSProperties } from 'react';
import { Dial, DialField, GlassCard, PillButton, SectionHeading, SettingsShell } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const WAVES = ['Sine', 'Saw', 'Square'];
const CATS = [{ id: 'sound', label: 'Sound', hint: 'What you hear' }, { id: 'picture', label: 'Picture', hint: 'What you see' }, { id: 'comfort', label: 'Comfort' }];

export function DialSection() {
  const [drive, setDrive] = useState(40), [room, setRoom] = useState(18), [wave, setWave] = useState(0), [open, setOpen] = useState(false), [cat, setCat] = useState('sound');
  const room2 = <DialField label="Room" value={room} defaultValue={18} onChange={setRoom} show={room ? `${room}%` : 'Off'} />;
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Dial" meta="drag up or down, scroll, or arrow keys; double-click resets; a click can go to the next option" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
        <Dial label={`Drive, ${WAVES[wave]}`} value={drive} defaultValue={40} onChange={setDrive} onClick={() => setWave((wave + 1) % WAVES.length)} size={76}><small>{WAVES[wave]}</small></Dial>
        {room2}
        <DialField label="Width" value={50} onChange={() => {}} show="Off" disabled />
        <PillButton size="sm" onClick={() => setOpen(true)}>Open the large window</PillButton>
      </div>
      {open ? (
        <SettingsShell title="Gallery" size="large" entrance="sprout" seeThrough categories={CATS} active={cat} onActive={setCat} onClose={() => setOpen(false)} closeLabel="Close">
          {room2}
        </SettingsShell>
      ) : null}
    </GlassCard>
  );
}
