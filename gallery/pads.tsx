// Gallery cards for NotePads, PadDock (the keyboard's pad section) and IconSelect (a drop-down with icons).
import { useState, type CSSProperties } from 'react';
import { GlassCard, IconSelect, NotePads, PAD_KEYS_4X4, PadDock, ScaleKeys, SectionHeading, Toggle, type IconOption, type PadPosition } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const KIT: Record<number, string> = { 36: 'kick', 37: 'rim', 38: 'snare', 39: 'clap', 42: 'hat', 46: 'open hat', 49: 'crash', 51: 'ride' };
const swatch = (c: string) => <span style={{ width: 28, height: 28, borderRadius: 8, background: c, display: 'block' }} />;
const OPTIONS: IconOption[] = [
  { value: 'w', label: 'wawaw', kind: 'Subtractive synth', icon: swatch('#d7a93b'), description: 'Three oscillators into a resonant low-pass.' },
  { value: 'p', label: 'pipip', kind: 'Chiptune tracker', icon: swatch('#46c08b') },
  { value: 't', label: 'tumut', kind: 'Drum machine', icon: swatch('#d1523f') },
  { value: 'v', label: 'vovov', kind: 'Vocal synth', icon: swatch('#7b8cf0') },
];

export function PadsSection() {
  const [held, setHeld] = useState<ReadonlySet<number>>(new Set());
  const [pos, setPos] = useState<PadPosition>('below');
  const [folded, setFolded] = useState(false);
  const [keys, setKeys] = useState(false);
  const [inst, setInst] = useState('p');
  const on = (n: number) => setHeld((h) => new Set(h).add(n));
  const off = (n: number) => setHeld((h) => { const x = new Set(h); x.delete(n); return x; });
  return (
    <>
      <GlassCard variant="panel" style={CARD}>
        <SectionHeading title="NotePads and PadDock" meta="velocity pads that dock above, below or right of a keyboard; drag the grip, or pick a dock" />
        <PadDock position={pos} onPosition={setPos} collapsed={folded} onCollapsed={setFolded}
          tools={<Toggle label="Computer keys" checked={keys} onChange={setKeys} />}
          pads={<NotePads label="Gallery pads" base={36} held={held} keys={keys ? PAD_KEYS_4X4 : undefined} names={(n) => KIT[n]} onDown={on} onUp={off} />}>
          <ScaleKeys label="Gallery keys" low={48} high={72} held={held} onDown={on} onUp={off} />
        </PadDock>
        <p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Held: {[...held].join(', ') || 'none'}. Press harder, or lower on a pad, for a louder hit.</p>
      </GlassCard>
      <GlassCard variant="panel" style={CARD}>
        <SectionHeading title="IconSelect" meta="icon, name and kind in the trigger and the list; type to search; arrows, Return, Escape" />
        <IconSelect label="Instrument" value={inst} options={OPTIONS} onChange={setInst}
          preview={(o) => <span>{o.label}: {o.description ?? o.kind}</span>} />
      </GlassCard>
    </>
  );
}
