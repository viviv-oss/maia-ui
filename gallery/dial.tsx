// Gallery card for Dial and DialField, and the large settings window that grows out of the middle.
import { useState, type CSSProperties } from 'react';
import { Captioned, ControlGrid, Dial, DialField, GlassCard, IconButton, Knob, Param, PillButton, RedoIcon, SectionHeading, MenuIcon, MailIcon, DocumentIcon, GitHubMarkIcon, SettingsShell, UndoIcon } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
// an example brand (three made-up stops); a real brand sets these on :root or its panel, never in maia-ui
const STOPS = { a: '#6fe3c4', b: '#8f9bff', c: '#f59ac8' };
const BRAND_ARC = { display: 'contents', '--dial-arc-1': STOPS.a, '--dial-arc-2': STOPS.b, '--dial-arc-3': STOPS.c } as CSSProperties;
const BRAND_TIP = { display: 'contents', '--dial-tip': '#fff', '--dial-tip-glow': `0 0 4px ${STOPS.a}, 0 0 10px ${STOPS.b}, 0 0 16px ${STOPS.c}` } as CSSProperties;
const BRAND_RING = { display: 'contents', '--dial-ring': `conic-gradient(from 225deg, ${STOPS.a}, ${STOPS.b}, ${STOPS.c}, ${STOPS.a})` } as CSSProperties;
const WAVES = ['Sine', 'Saw', 'Square'];
const CATS = [{ id: 'sound', label: 'Sound', hint: 'What you hear' }, { id: 'picture', label: 'Picture', hint: 'What you see' }, { id: 'comfort', label: 'Comfort' }];

export function DialSection() {
  const [zoom, setZoom] = useState(1.05), [turn, setTurn] = useState(0), [depth, setDepth] = useState(1), [style, setStyle] = useState(0);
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
      <SectionHeading title="A brand's dial" meta="the same Dial, restyled only through tokens: --dial-arc-1..3 along the arc, --dial-tip and --dial-tip-glow on the tick, --dial-ring on hover or drag" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
        <Captioned word="Plain"><Dial label="Drive, plain" value={drive} defaultValue={40} onChange={setDrive} size={64} /></Captioned>
        <Captioned word="Arc"><span style={BRAND_ARC}><Dial label="Drive, brand arc" value={drive} defaultValue={40} onChange={setDrive} size={64} /></span></Captioned>
        <Captioned word="Tip"><span style={BRAND_TIP}><Dial label="Drive, brand tip" value={drive} defaultValue={40} onChange={setDrive} size={64} /></span></Captioned>
        <Captioned word="Ring"><span style={BRAND_RING}><Dial label="Drive, brand ring" value={drive} defaultValue={40} onChange={setDrive} size={64} /></span></Captioned>
      </div>
      <SectionHeading title="Knob, with the Dial's ways" meta="look=hardware, layout=beside: a press goes to the next option, Delete or double-click resets" />
      <ControlGrid columns={2}>
        <Param label="Zoom" value={zoom} min={0.5} max={3} step={0.05} unit="×" defaultValue={1} onChange={setZoom} variant="dial" look="hardware" layout="beside" />
        <Param label="Turn" value={turn} min={-180} max={180} step={1} unit="°" defaultValue={0} onChange={setTurn} variant="dial" look="hardware" layout="beside" />
        <Param label="Depth" value={depth} min={0} max={2} step={0.01} defaultValue={1} onChange={setDepth} variant="dial" look="hardware" layout="beside" />
        <Knob label={`Style, ${WAVES[style]}`} value={drive} min={0} max={100} step={1} display={`${drive}% · ${WAVES[style]}`} defaultValue={40} onChange={setDrive} onClick={() => setStyle((style + 1) % WAVES.length)} look="hardware" layout="beside" />
      </ControlGrid>
      <div style={{ display: 'flex', gap: 18, marginTop: 14 }}>
        <Knob label="Zoom" value={zoom} min={0.5} max={3} step={0.05} display={`${zoom} ×`} defaultValue={1} onChange={setZoom} />
        <Knob label="Turn" value={turn} min={-180} max={180} step={1} display={`${turn}°`} defaultValue={0} onChange={setTurn} layout="beside" />
        <Captioned word="Undo"><IconButton aria-label="Undo"><UndoIcon size={18} /></IconButton></Captioned>
        <Captioned word="Redo"><IconButton aria-label="Redo"><RedoIcon size={18} /></IconButton></Captioned>
        <Captioned word="Menu"><IconButton aria-label="Menu"><MenuIcon size={18} /></IconButton></Captioned>
        <Captioned word="Mail"><IconButton aria-label="Email"><MailIcon size={18} /></IconButton></Captioned>
        <Captioned word="GitHub"><IconButton aria-label="GitHub"><GitHubMarkIcon size={18} /></IconButton></Captioned>
        <Captioned word="Document"><IconButton aria-label="Document"><DocumentIcon size={18} /></IconButton></Captioned>
      </div>
      {open ? (
        <SettingsShell title="Gallery" size="large" entrance="sprout" seeThrough categories={CATS} active={cat} onActive={setCat} onClose={() => setOpen(false)} closeLabel="Close">
          {room2}
        </SettingsShell>
      ) : null}
    </GlassCard>
  );
}
