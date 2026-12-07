// Gallery card for OnAirDot and StationCard (new in maia-ui): ozo fm's station list.
import { useState, type CSSProperties } from 'react';
import { GlassCard, GlyphMark, OnAirDot, SectionHeading, StationCard, StationGrid, StationTile, type GlyphPart } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const GRID: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 };

// Neutral demo shapes and tints (an app passes its own).
const WAVE: GlyphPart[] = [{ el: 'path', a: { d: 'M6 24c6-10 12-10 18 0s12 10 18 0' } }];
const RINGS: GlyphPart[] = [{ el: 'circle', a: { cx: 24, cy: 24, r: 6 } }, { el: 'circle', a: { cx: 24, cy: 24, r: 14 }, dim: 0.5 }];
const STEPS: GlyphPart[] = [{ el: 'polyline', a: { points: '8,36 8,26 20,26 20,16 32,16 32,8 40,8' } }];
const DOT: GlyphPart[] = [{ el: 'circle', a: { cx: 24, cy: 24, r: 8 }, fill: true }];
const TILES = [
  { id: 'deep', title: 'Deep and dubby', line: 'Deep house, dub techno', state: 'synced' as const, now: 'Dub techno · bar 12 of 48', parts: RINGS, tint: 'var(--live)' },
  { id: 'warp', title: 'Warp field', line: 'Glitch into ambient glitch', state: 'synced' as const, now: 'Ambient glitch · bar 3 of 48', parts: WAVE, tint: 'var(--ink)' },
  { id: 'steps', title: 'Steps', line: 'A third synced station', state: 'synced' as const, now: 'Stop 2 · bar 9 of 32', parts: STEPS, tint: 'var(--ink-dim)' },
  { id: 'live', title: 'A broadcast', line: 'The live stream', state: 'off' as const, now: 'Off air now', parts: DOT, tint: 'var(--error)' },
];

export function StationSection() {
  const [on, setOn] = useState('deep');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="OnAirDot · StationCard" meta="a station list: live dot, what plays now, loop bar, Tune in; still under Reduce Motion and Performance mode" />
      <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
        <OnAirDot state="live" showLabel /><OnAirDot state="synced" showLabel /><OnAirDot state="off" showLabel />
      </div>
      <div style={GRID}>
        <StationCard title="Deep and dubby" line="Deep house, dub techno, deep dubstep" state="synced" now="Dub techno · bar 12 of 48" progress={0.4} progressText="stop 2 of 4" current={on === 'deep'} onTune={() => setOn('deep')} />
        <StationCard title="Warp field" line="Glitch into ambient glitch" state="synced" now="Ambient glitch · bar 3 of 48" progress={0.7} progressText="stop 4 of 5" current={on === 'warp'} onTune={() => setOn('warp')} />
        <StationCard title="A broadcast" line="The live stream, simulcast" state="live" now="On air" current={on === 'live'} onTune={() => setOn('live')} />
        <StationCard title="Another broadcast" line="Off until it starts again" state="off" stateLabel="Off air" href="" />
      </div>
      <SectionHeading title="StationTile · StationGrid" meta="one tap per station: glyph, name, line, what is on now; 2, 3 or 4 columns; the app passes the glyph and --station-accent" />
      <StationGrid label="Stations">
        {TILES.map((t) => (
          <StationTile key={t.id} title={t.title} line={t.line} state={t.state} now={t.now} current={on === t.id} onTune={() => setOn(t.id)}
            glyph={<GlyphMark parts={t.parts} size={28} />} style={{ '--station-accent': t.tint } as CSSProperties} />
        ))}
      </StationGrid>
    </GlassCard>
  );
}
