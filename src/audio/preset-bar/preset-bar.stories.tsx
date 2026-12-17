// Gallery card for PresetBar: a plugin header with the bar, its browser, A/B slots and Bypass, all working. Silent.
import { useState, type CSSProperties } from 'react';
import { AbSlots, BypassButton, GlassCard, PresetBar, PresetBrowser, SectionHeading, stepPreset, type PresetEntry } from '../../index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const DEMO_PRESETS: PresetEntry[] = [
  { id: 'flat', name: 'Flat', source: 'factory', category: 'Mix', glyph: 'meld', notes: 'Nothing on: a starting point.' },
  { id: 'polish', name: 'Master Polish', source: 'factory', category: 'Master', glyph: 'sun', tags: ['gentle'], notes: 'Rumble out, a touch of air.' },
  { id: 'deess', name: 'Vocal De-Ess', source: 'factory', category: 'Vocal', glyph: 'wave', notes: 'Sibilance tamed only when it happens.' },
  { id: 'kick', name: 'Bass Under the Kick', source: 'factory', category: 'Bass', glyph: 'floor', notes: 'The bass ducks where the kick sits.' },
  { id: 'mine', name: 'Snare Crack', source: 'user', category: 'Drums', glyph: 'pop', notes: 'Saved from a session.' },
  { id: 'stage', name: 'Stage Vocal', source: 'cloud', category: 'Vocal', glyph: 'wave', notes: 'From the other Mac.', away: true },
];

export function PresetBarSection() {
  const [cur, setCur] = useState('polish');
  const [edited, setEdited] = useState(true);
  const [open, setOpen] = useState(false);
  const [before, setBefore] = useState<{ cur: string; edited: boolean } | null>(null);
  const [favs, setFavs] = useState(() => new Set(['deess']));
  const [slots, setSlots] = useState([{ cur: 'polish', edited: true }, { cur: 'flat', edited: false }]);
  const [active, setActive] = useState(0);
  const [bypass, setBypass] = useState(false);
  const [note, setNote] = useState('');
  const current = DEMO_PRESETS.find((x) => x.id === cur);
  const load = (id: string) => { setCur(id); setEdited(false); };
  const fav = (id: string) => setFavs((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const snap = () => slots.map((x, i) => (i === active ? { cur, edited } : x));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="PresetBar, PresetBrowser, AbSlots, BypassButton" meta="one plugin header: presets, A/B slots, and Bypass at the right end" />
      <div style={{ position: 'relative', height: 380, border: '1px solid var(--hairline)', borderRadius: 'var(--radius-panel)', overflow: 'hidden' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderBottom: '1px solid var(--hairline-soft)' }}>
          <b>Plugin</b>
          <PresetBar current={current} edited={edited} open={open} keys={{ previous: '⌥←', next: '⌥→', save: '⌘S' }}
            onOpenChange={(o) => { if (o) setBefore({ cur, edited }); else setBefore(null); setOpen(o); }}
            onStep={(d) => { const n = stepPreset(DEMO_PRESETS, cur, d); if (n) load(n.id); }}
            favourite={favs.has(cur)} onFavourite={() => fav(cur)}
            onSave={() => setNote(current?.source === 'factory' ? 'Factory presets don’t change: Save As…' : `Saved ${current?.name}`)}
            actions={[
              { id: 'saveas', label: 'Save As…', hint: '⇧⌘S', onSelect: () => setNote('Save As') },
              { id: 'rename', label: 'Rename…', disabled: current?.source === 'factory', onSelect: () => setNote('Rename') },
              { id: 'del', label: 'Delete', danger: true, disabled: current?.source === 'factory', onSelect: () => setNote('Moved to the Trash') },
            ]}>
            <AbSlots count={slots.length} active={active} edited={snap().map((x) => x.edited)} matchDb={-0.4}
              titles={snap().map((x) => DEMO_PRESETS.find((p) => p.id === x.cur)?.name ?? '')}
              onSwitch={(i) => { const s = snap(); setSlots(s); setActive(i); setCur(s[i]!.cur); setEdited(s[i]!.edited); }}
              onCopy={(i) => { const s = snap(); s[i] = { cur, edited }; setSlots(s); }}
              onAdd={() => { const s = [...snap(), { cur, edited }]; setSlots(s); setActive(s.length - 1); }} />
          </PresetBar>
          <span style={{ flex: 1 }} />
          <BypassButton on={bypass} onChange={setBypass} />
        </header>
        <div style={{ padding: 14, color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }} onPointerDown={() => setEdited(true)}>
          Press here to change the sound (the preset shows as edited). {note}
        </div>
        {open ? (
          <PresetBrowser presets={DEMO_PRESETS} currentId={cur} edited={edited} favourites={favs} onFavourite={fav} onLoad={load}
            onKeep={() => { setBefore(null); setOpen(false); }}
            onRevert={() => { if (before) { setCur(before.cur); setEdited(before.edited); } setBefore(null); setOpen(false); }}
            style={{ position: 'absolute', top: 46, left: 60, width: 640, bottom: 14 }} />
        ) : null}
      </div>
    </GlassCard>
  );
}
