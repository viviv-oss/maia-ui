// maia-ui gallery card for Tracker, moved here from gallery/main.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, Note, PlayButton, SectionHeading, Transport, TrackerGrid, MacroGraph, ClipLanes, SongMap, TrackerStack, TrackerBar, type GridPos, type GridSel, type Clip } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const NOTE_NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];

const DEMO_ROWS = 32;

const demoCell = (r: number, c: number): string[] => {
  const hit = c === 0 ? r % 4 === 0 : c === 1 ? r % 8 === 2 : r % 16 === 0;
  if (!hit) return ['---', '..', '..', '...'];
  const n = [60, 64, 67, 72][(r / 4) % 4 | 0]! - (c === 2 ? 24 : 0);
  return [`${NOTE_NAMES[n % 12]}${Math.floor(n / 12) - 1}`, `0${c + 1}`, '..', c === 0 && r % 8 === 0 ? '037' : '...'];
};

const DEMO_COLS = [{ id: 'a', label: 'Pulse 1' }, { id: 'b', label: 'Pulse 2' }, { id: 'c', label: 'Triangle' }];

const DEMO_FIELDS = [{ id: 'note', label: 'Note', width: 3 }, { id: 'inst', label: 'Instrument', width: 2 }, { id: 'vol', label: 'Volume', width: 2 }, { id: 'fx', label: 'Effect', width: 3 }];

export function TrackerSection() {
  const [cursor, setCursor] = useState<GridPos>({ row: 0, col: 0, field: 0 });
  const [sel, setSel] = useState<GridSel | null>(null);
  const [play, setPlay] = useState<number | null>(null);
  const [vol, setVol] = useState<number[]>([15, 14, 12, 10, 8, 8, 6, 4]);
  const [loop, setLoop] = useState<number | null>(4);
  const [rel, setRel] = useState<number | null>(6);
  const [arp, setArp] = useState<number[]>([0, 4, 7, 12]);
  const [clips, setClips] = useState<Clip[]>([
    { id: 'a0', lane: 0, start: 0, length: 64, label: '00', repeatEvery: 32, notes: [{ t: 0, len: 4, pitch: 60 }, { t: 4, len: 4, pitch: 64 }, { t: 8, len: 4, pitch: 67 }, { t: 12, len: 4, pitch: 72 }] },
    { id: 'a1', lane: 0, start: 64, length: 32, label: '01', notes: [{ t: 0, len: 8, pitch: 72 }, { t: 8, len: 8, pitch: 71 }] },
    { id: 'b0', lane: 1, start: 32, length: 64, label: '02', fx: [{ t: 0, v: 0.2 }, { t: 16, v: 0.6 }, { t: 32, v: 1 }] },
  ]);
  const [sid, setSid] = useState<string | null>(null);
  const [aloop, setALoop] = useState<{ start: number; end: number } | null>(null);
  useEffect(() => {
    if (play === null) return;
    const t = window.setInterval(() => setPlay((p) => ((p ?? 0) + 1) % DEMO_ROWS), 120);
    return () => window.clearInterval(t);
  }, [play === null]);
  const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const m: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = m[e.key];
    if (!d) return;
    e.preventDefault();
    setCursor((c) => {
      let f = c.field + d[1], col = c.col;
      if (f < 0) { col = Math.max(0, col - 1); f = col === c.col ? 0 : DEMO_FIELDS.length - 1; }
      if (f >= DEMO_FIELDS.length) { col = Math.min(DEMO_COLS.length - 1, col + 1); f = col === c.col ? DEMO_FIELDS.length - 1 : 0; }
      return { row: Math.min(DEMO_ROWS - 1, Math.max(0, c.row + d[0])), col, field: f };
    });
  };
  const map = [0, 1, 2].map((c) => ({ label: DEMO_COLS[c]!.label, values: Array.from({ length: 96 }, (_, r) => (demoCell(r % DEMO_ROWS, c)[0] !== '---' ? 1 : 0.1)) }));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Tracker" meta="new" />
      <TrackerStack>
      <TrackerBar label="Transport">
        <PlayButton playing={play !== null} stopKind="stop" onClick={() => setPlay(play === null ? 0 : null)} />
        <Note>A made-up pattern. Click a field, drag or Shift-click to select, arrows move the cursor.</Note>
      </TrackerBar>
      <SongMap label="Gallery song map" lanes={map} playhead={play} lens={{ start: 0, end: DEMO_ROWS }} marks={[32, 64]} onSeek={(u) => setPlay(u % DEMO_ROWS)} />
      <TrackerGrid label="Gallery pattern" columns={DEMO_COLS} fields={DEMO_FIELDS} rows={DEMO_ROWS} cell={demoCell} cursor={cursor}
        selection={sel} playRow={play} focusRow={play ?? cursor.row} height={280} onCursor={setCursor} onSelect={setSel} onKeyDown={key} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
        <MacroGraph label="Volume macro" values={vol} min={0} max={15} onChange={setVol} loop={loop} release={rel} onLoop={setLoop} onRelease={setRel} />
        <MacroGraph label="Arp macro" values={arp} min={-12} max={12} bipolar onChange={setArp} format={(v) => `${v > 0 ? '+' : ''}${v} st`} />
      </div>
      <Note>Macros: draw with the pointer; click the strip for the loop, Shift-click for the release; L and R on a focused step.</Note>
      <ClipLanes label="Gallery arrangement" lanes={[{ id: 'a', label: 'Pulse 1' }, { id: 'b', label: 'Pulse 2', color: 'var(--warn)' }]} length={160} unitWidth={4}
        ruler={[0, 16, 32, 48, 64, 80, 96, 112, 128, 144].map((at, i) => ({ at, label: String(i + 1) }))}
        clips={clips.map((c) => ({ ...c, selected: c.id === sid }))} playhead={play} loop={aloop} snap={16}
        onSelect={(id) => setSid(id)} onLoop={setALoop} onSeek={(u) => setPlay(u % DEMO_ROWS)}
        onMove={(id, lane, start) => setClips((cs) => cs.map((c) => (c.id === id ? { ...c, lane, start } : c)))}
        onResize={(id, length) => setClips((cs) => cs.map((c) => (c.id === id ? { ...c, length } : c)))}
        onDuplicate={(id) => setClips((cs) => { const c = cs.find((x) => x.id === id)!; return [...cs, { ...c, id: `${id}+${cs.length}`, start: c.start + c.length }]; })}
        onDelete={(id) => setClips((cs) => cs.filter((c) => c.id !== id))} />
      <Note>Arrangement: drag a clip to move it, its right edge to repeat it; arrows move, Shift+arrows resize, Cmd+D duplicates, Delete removes. Drag on the ruler for a loop.</Note>
      </TrackerStack>
    </GlassCard>
  );
}
