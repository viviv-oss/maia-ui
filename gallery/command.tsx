// Gallery cards for Kbd, ShortcutRecorder, CommandPalette, ContextMenu and DockPanel.
import { useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, PillButton, SectionHeading } from '../src/index';
import { CommandPalette, ContextMenu, DockPanel, Kbd, ShortcutRecorder, type DockSide, type DockState } from '../src/components/Command';
import { normalizeChord } from '../src/keys';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 };
const ITEMS = [
  { id: 'hud', label: 'Performance HUD', sub: 'Audio load, dropouts, fps, memory', chord: 'Mod+Shift+.', group: 'View' },
  { id: 'sheet', label: 'Cheat sheet', sub: 'What every knob does', chord: 'Shift+/', group: 'Help' },
  { id: 'play', label: 'Play or pause', chord: 'Space', group: 'Audio' },
  { id: 'palette', label: 'Command palette', chord: 'Mod+k', group: 'Global' },
];

export function CommandSection() {
  const [rec, setRec] = useState<string | null>('Mod+Shift+.');
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [ran, setRan] = useState('');
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [lock, setLock] = useState(false);
  const [side, setSide] = useState<DockSide>('bottom-right'), [state, setState] = useState<DockState>('tab'), [at, setAt] = useState<{ x: number; y: number }>();
  const [dock, setDock] = useState(false);
  const shown = useMemo(() => ITEMS.filter((i) => i.label.toLowerCase().includes(q.toLowerCase())), [q]);
  const taken = ITEMS.map((i) => normalizeChord(i.chord));
  return (
    <>
      <GlassCard variant="panel" style={CARD}>
        <SectionHeading title="Kbd and ShortcutRecorder" meta="⌘ on a Mac, Ctrl elsewhere; click and press keys" />
        <div style={{ ...ROW, marginTop: 12 }}>
          <Kbd chord="Mod+k" /> <Kbd chord="Mod+Shift+." /> <Kbd chord="Shift+/" /> <Kbd chord="Mod+Alt+1" />
          <ShortcutRecorder label="Performance HUD" value={rec} defaultValue="Mod+Shift+." onChange={setRec}
            check={(c) => (taken.includes(c) && c !== 'Mod+Shift+.' ? `${c} is already used by another command` : null)} />
        </div>
      </GlassCard>
      <GlassCard variant="panel" style={CARD}>
        <SectionHeading title="CommandPalette and ContextMenu" meta={ran ? `ran: ${ran}` : 'search and run; right-click the knob'} />
        <div style={{ ...ROW, marginTop: 12 }}>
          <PillButton onClick={() => setOpen(true)}>Open palette</PillButton>
          <span role="button" tabIndex={0} className="outline-pill" onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }); }}>Right-click this knob</span>
          <PillButton onClick={() => setDock((d) => !d)}>{dock ? 'Hide' : 'Show'} DockPanel</PillButton>
        </div>
        <CommandPalette open={open} onClose={() => setOpen(false)} items={shown} query={q} onQuery={setQ} onRun={(i) => { setRan(i.label); setOpen(false); }} placeholder="Run a command" />
        {menu && <ContextMenu at={menu} title="Cutoff" onClose={() => setMenu(null)} find={(t) => ITEMS.filter((i) => i.label.toLowerCase().includes(t.toLowerCase())).map((i) => ({ id: i.id, label: i.label, sub: 'Palette', run: () => setRan(i.label) }))}
          sections={[
            { title: 'Value', items: [
              { id: 'reset', label: 'Reset to default', hint: 'double-click', run: () => setRan('Reset') },
              { id: 'copy', label: 'Copy value', hint: <Kbd chord="Mod+c" />, run: () => setRan('Copy') },
              { id: 'rand', label: 'Randomise within range', run: () => setRan('Randomise') },
              { id: 'lock', label: 'Lock', checked: lock, run: () => setLock(!lock) },
            ] },
            { items: [{ id: 'learn', label: 'MIDI learn', run: () => setRan('MIDI learn') }, { id: 'explain', label: 'Explain this knob', hint: <Kbd chord="Shift+/" />, run: () => setRan('Explain') }] },
          ]} />}
      </GlassCard>
      {dock && <DockPanel title="Dock panel" tabLabel="Dock" strip="62% · 0 dropouts · 60 fps" side={side} state={state} onSide={setSide} onState={setState} at={at} onMove={setAt}
        sides={['top-left', 'top-right', 'bottom-left', 'bottom-right', 'left', 'right', 'bottom', 'floating']} onClose={() => setDock(false)}>
        <p>Drag the header: near a corner or an edge it docks there, else it floats. Collapse it to a strip, expand it to full.</p>
      </DockPanel>}
    </>
  );
}
