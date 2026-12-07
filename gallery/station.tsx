// Gallery card for OnAirDot and StationCard (new in maia-ui): ozo fm's station list.
import { useState, type CSSProperties } from 'react';
import { GlassCard, OnAirDot, SectionHeading, StationCard } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const GRID: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 };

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
    </GlassCard>
  );
}
