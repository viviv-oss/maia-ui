// Gallery: SidePanel, the right-edge panel (resizable, remembered, a bottom sheet on a phone).
import { useState } from 'react';
import { GlassCard, GlyphStrip, GlyphStripButton, GlyphStripGap, LauncherList, LauncherRow, PillButton, SectionHeading, SidePanel, STRIP_WIDTH, sidePanel } from '../src/index';

const TOOLS = [['Capture', 'The look-back buffer', 'Shift+r'], ['lopol', 'Loop station', 'Alt+l'], ['Radio', 'Background music', ''], ['kekek', 'Jam keys', '']] as const;

const panel = sidePanel('maia.gallery.side.v1');

export function SidePanelSection() {
  const [on, setOn] = useState<string[]>([]), [pins, setPins] = useState<string[]>([]);
  const flip = (a: string[], x: string) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  return (
    <GlassCard style={{ marginBottom: 'var(--space-5)' }}>
      <SectionHeading title="SidePanel" meta="right edge · resizable · a sheet on a phone" />
      <p style={{ color: 'var(--ink-dim)' }}>Opens at the right edge. Drag its left edge (or focus the grip and use the arrows) to resize; Escape or × closes it. It remembers open and width per machine, and writes --side-reserve while open so pages can keep room for it. Under 700 px it is a bottom sheet.</p>
      <PillButton onClick={() => panel.toggle()}>Toggle the side panel</PillButton>
      <GlyphStrip label="Tools">
        {TOOLS.slice(0, 3).map(([t, , chord], i) => <GlyphStripButton key={t} icon={<span style={{ fontSize: 11 }}>{t.slice(0, 2)}</span>} label={t} chord={chord || undefined} on={on.includes(t)} hue={['#ff8fd6', '#7fd1ff', '#c8ff7f'][i]} onClick={() => setOn((a) => flip(a, t))} />)}
        <GlyphStripGap />
        <GlyphStripButton icon={<span style={{ fontSize: 11 }}>Lib</span>} label="Library" onClick={() => panel.toggle()} />
      </GlyphStrip>
      <SidePanel store={panel} label="Library" inset={STRIP_WIDTH} title="Library" tools={<PillButton size="sm">Pinned</PillButton>}>
        <LauncherList label="Tools">
          {[...TOOLS].sort((a, b) => Number(pins.includes(b[0])) - Number(pins.includes(a[0]))).map(([t, line, chord]) => (
            <LauncherRow key={t} icon={<span style={{ width: 8, height: 8, borderRadius: 4, background: 'currentColor' }} />} title={t} line={line} chord={chord || undefined}
              on={on.includes(t)} onToggle={() => setOn((a) => flip(a, t))} pinned={pins.includes(t)} onPin={() => setPins((a) => flip(a, t))} />
          ))}
        </LauncherList>
      </SidePanel>
    </GlassCard>
  );
}
