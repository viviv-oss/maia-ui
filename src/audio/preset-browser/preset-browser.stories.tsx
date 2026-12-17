// Gallery card for PresetBrowser on its own, wide and compact. Silent.
import { useState, type CSSProperties } from 'react';
import { GlassCard, PresetBrowser, SectionHeading, type PresetEntry } from '../../index';

const DEMO_PRESETS: PresetEntry[] = [
  { id: 'polish', name: 'Master Polish', source: 'factory', category: 'Master', glyph: 'sun', tags: ['gentle'], notes: 'Rumble out, a touch of air.' },
  { id: 'deess', name: 'Vocal De-Ess', source: 'factory', category: 'Vocal', glyph: 'wave', notes: 'Sibilance tamed only when it happens.' },
  { id: 'mine', name: 'Snare Crack', source: 'user', category: 'Drums', glyph: 'pop', notes: 'Saved from a session.' },
  { id: 'stage', name: 'Stage Vocal', source: 'cloud', category: 'Vocal', glyph: 'wave', notes: 'From the other Mac.', away: true },
];

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
export function PresetBrowserSection() {
  const [cur, setCur] = useState('deess');
  const [favs, setFavs] = useState(() => new Set(['polish']));
  const fav = (id: string) => setFavs((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const props = { presets: DEMO_PRESETS, currentId: cur, edited: false, favourites: favs, onFavourite: fav, onLoad: setCur, onKeep: () => {}, onRevert: () => {} };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="PresetBrowser" meta="sources and categories, search, ↑↓ to try, Return keeps, Escape goes back" />
      <div style={{ display: 'grid', gap: 12 }}>
        <PresetBrowser {...props} lastEdit={{ from: 'Master Polish', onRestore: () => setCur('polish') }} style={{ height: 300 }} />
        <PresetBrowser {...props} compact style={{ height: 260, maxWidth: 420 }} />
      </div>
    </GlassCard>
  );
}
