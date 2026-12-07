// Gallery card for MiniTransport and VolumePopover (new in maia-ui): the pause and volume that stay when a page hides
// its own controls. Silent: nothing here makes sound, the play state and volume are only shown.
import { useState, type CSSProperties } from 'react';
import { GlassCard, IconButton, MiniTransport, SectionHeading, VolumePopover, ExpandIcon } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function MiniTransportSection() {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [shown, setShown] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="MiniTransport · VolumePopover" meta="pause and volume that stay reachable when a page hides its controls; hover, tap or arrow keys for volume" />
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center', paddingTop: 140 }}>
        <MiniTransport playing={playing} onPlay={() => setPlaying(!playing)} volume={volume} onVolume={setVolume}>
          <IconButton aria-label="Show the controls" onClick={() => setShown('Show the controls pressed')}><ExpandIcon size={16} /></IconButton>
        </MiniTransport>
        <VolumePopover value={volume} onChange={setVolume} />
        <span style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>{playing ? 'Playing' : 'Paused'} · volume {Math.round(volume * 100)}% {shown && `· ${shown}`}</span>
      </div>
    </GlassCard>
  );
}
