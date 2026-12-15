// maia-ui gallery card for Transport, moved here from gallery/main.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { GlassCard, PlayButton, SectionHeading, Transport } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const monoLabel: CSSProperties = {
  display: 'block', marginTop: 8, fontFamily: 'var(--mono)', fontSize: 10,
  color: 'var(--ink-faint)', whiteSpace: 'nowrap',
};

export function TransportSection() {
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(2);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Transport" meta="from Merope" />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
        <Transport
          playing={playing}
          onClick={() => setPlaying((p) => !p)}
          onPrevious={() => setTrack((t) => Math.max(1, t - 1))}
          onNext={() => setTrack((t) => t + 1)}
        />
        <PlayButton small stopKind="stop" playing={playing} onClick={() => setPlaying((p) => !p)} />
        <span style={{ ...monoLabel, marginTop: 0 }}>
          Track {String(track).padStart(2, '0')} · {playing ? 'playing' : 'paused'}
        </span>
      </div>
    </GlassCard>
  );
}
