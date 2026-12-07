// Gallery card for SoundLocator / SoundLocatePopover (new in maia-ui). Silent: the levels are made up.
import { useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, SoundLocatePopover, SoundLocator, type LocatorRow } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ROWS: LocatorRow[] = [
  { id: 'radio', name: 'Deep and dubby', kind: 'radio station', where: 'Radio pop' },
  { id: 'wubuw', name: 'wubuw', kind: 'engine', where: 'Instruments' },
  { id: 'loop', name: 'Demo loop', kind: 'demo loop', where: 'Folof feed', noMeter: true },
];

export function SoundLocatorSection() {
  const [rows, setRows] = useState(ROWS);
  const [said, setSaid] = useState('');
  const flip = (id: string, k: 'muted' | 'soloed') => setRows(rows.map((r) => (r.id === id ? { ...r, [k]: !r[k] } : r)));
  const level = (id: string) => 0.05 + 0.15 * Math.abs(Math.sin(Date.now() / (300 + id.length * 90)));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SoundLocator · SoundLocatePopover" meta="what is making that noise: name, kind, where, level, and go / solo / mute / stop" />
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <SoundLocatePopover count={rows.length} rows={rows} getLevel={level} onJump={(id) => setSaid(`Go ${id}`)} onSolo={(id) => flip(id, 'soloed')} onMute={(id) => flip(id, 'muted')} onStop={(id) => setSaid(`Stop ${id}`)} footer="Buffer 0.4 s · load low" />
        <div style={{ width: 340 }}><SoundLocator rows={rows} getLevel={level} onMute={(id) => flip(id, 'muted')} onStop={(id) => setSaid(`Stop ${id}`)} /></div>
        <span style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>{said}</span>
      </div>
    </GlassCard>
  );
}
