// Gallery card for AudioDrop: four slots (a meld) and one (a deck). Dropped songs are decoded here in the browser;
// nothing is uploaded and nothing plays.
import { useState, type CSSProperties } from 'react';
import { AudioDrop, GlassCard, SectionHeading, decodeAudioFile, type AudioDropItem } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
/** A made-up song shape, so the card shows a full slot before anything is dropped. */
const DEMO: AudioDropItem = { id: 'demo', name: 'night-bus-loop.wav', duration: 221, peaks: Array.from({ length: 200 }, (_, i) => Math.min(1, i / 20) * Math.min(1, (200 - i) / 30) * (0.45 + 0.5 * Math.abs(Math.sin(i * 1.7)))) };

function useSongs(start: AudioDropItem[], max: number) {
  const [items, setItems] = useState<AudioDropItem[]>(start);
  const patch = (id: string, p: Partial<AudioDropItem>) => setItems((cur) => cur.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const onFiles = (files: File[], at: number) => {
    const added = files.map((f, k) => ({ id: `${f.name}-${Date.now()}-${k}`, name: f.name, status: 'reading' as const, file: f }));
    setItems((cur) => {
      const next = [...cur];
      if (at < next.length) next.splice(at, 1, ...added.map(({ file: _f, ...x }) => x));
      else next.push(...added.map(({ file: _f, ...x }) => x));
      return next.slice(0, max);
    });
    for (const a of added) decodeAudioFile(a.file).then((d) => patch(a.id, { duration: d.duration, peaks: d.peaks, status: 'ready' }), () => patch(a.id, { status: 'error', note: 'Could not read this song' }));
  };
  const onRemove = (id: string) => setItems((cur) => cur.filter((x) => x.id !== id));
  const onMove = (from: number, to: number) => setItems((cur) => { const next = [...cur]; const [x] = next.splice(from, 1); next.splice(to, 0, x); return next; });
  return { items, onFiles, onRemove, onMove };
}

export function AudioDropSection() {
  const meld = useSongs([DEMO, { id: 'reading', name: 'field-rain.flac', status: 'reading' }], 4);
  const deck = useSongs([], 1);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="AudioDrop" meta="drop songs or click a slot; Alt and an arrow key, or a drag, reorders; Delete removes" />
      <div style={{ display: 'grid', gap: 18 }}>
        <AudioDrop label="Sounds" slots={4} {...meld} />
        <div style={{ maxWidth: 380 }}>
          <AudioDrop label="Deck A, your song" slots={1} emptyLabel="Drop a song on this deck" {...deck} />
        </div>
      </div>
    </GlassCard>
  );
}
