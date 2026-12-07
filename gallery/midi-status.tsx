// Gallery card for MidiStatusChip (new in maia-ui): what a playable page hears over MIDI, with a note-activity dot.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, MidiStatusChip, SectionHeading, type MidiChipState } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const STATES: readonly MidiChipState[] = ['on', 'none', 'off', 'asking', 'denied', 'unsupported'];

export function MidiStatusSection() {
  const [active, setActive] = useState(false);
  const [opened, setOpened] = useState('');
  // A fake keyboard: a note about every 600 ms lights the dot for 120 ms.
  useEffect(() => {
    let off = 0;
    const id = setInterval(() => { setActive(true); off = window.setTimeout(() => setActive(false), 120); }, 600);
    return () => { clearInterval(id); clearTimeout(off); };
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="MidiStatusChip" meta="top of a playable page: what MIDI it hears, a dot per note; a button to the app's MIDI settings" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {STATES.map((s) => (
          <MidiStatusChip key={s} state={s} device="Arturia KeyStep" channel={s === 'on' ? 1 : undefined} active={active} onClick={() => setOpened(s)} />
        ))}
        <MidiStatusChip state="on" device="All inputs (2)" channel="omni" active={active} />
      </div>
      <p style={{ marginTop: 10, color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>{opened ? `Pressed: ${opened} (the app opens its MIDI settings here).` : 'Press a chip.'}</p>
    </GlassCard>
  );
}
