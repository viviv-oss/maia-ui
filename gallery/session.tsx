// Gallery card for ClipSlot, SessionGrid and TrackHeader (new in maia-ui): a made-up four-track session you can
// launch, with a fake bar clock so queued slots start on the next bar; and the same tracks as ClipLanes with heads.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ClipLanes, GlassCard, SectionHeading, SessionGrid, TrackHeader, rulerMarks, type Clip, type SessionCell } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const TRACKS = ['Drums', 'Bass', 'Keys', 'Air'];
const SCENES = ['Intro', 'Verse', 'Lift', 'Peak'];
const HAS = (t: number, s: number) => (t + s) % 3 !== 2;

export function SessionSection() {
  const [playing, setPlaying] = useState<(number | null)[]>([0, null, null, null]);
  const [queued, setQueued] = useState<(number | null | 'stop')[]>([null, null, null, null]);
  const [beat, setBeat] = useState(0);
  const [mute, setMute] = useState<boolean[]>([false, false, false, false]);
  const [solo, setSolo] = useState<boolean[]>([false, false, false, false]);
  useEffect(() => {
    const id = setInterval(() => setBeat((b) => b + 1), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (beat % 4 !== 0 || queued.every((q) => q === null)) return;
    setPlaying((p) => p.map((v, t) => (queued[t] === 'stop' ? null : queued[t] ?? v)));
    setQueued([null, null, null, null]);
  }, [beat]); // eslint-disable-line react-hooks/exhaustive-deps
  const cell = (t: number, s: number): SessionCell | null => {
    if (!HAS(t, s)) return null;
    const state = queued[t] === s ? 'queued' : playing[t] === s ? (queued[t] === 'stop' || typeof queued[t] === 'number' ? 'stopping' : 'playing') : 'stopped';
    return { label: `${SCENES[s]} ${TRACKS[t]!.toLowerCase()}`, state, progress: (beat % 16) / 16, detail: '4 bars' };
  };
  const clips: Clip[] = useMemo(() => TRACKS.flatMap((_, t) => [0, 1, 2].filter((s) => HAS(t, s)).map((s) => ({ id: `${t}-${s}`, lane: t, start: s * 16, length: 16, label: `${SCENES[s]} ${TRACKS[t]!.toLowerCase()}` }))), []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SessionGrid" meta="ClipSlot, TrackHeader, and ClipLanes with lane heads" />
      <div style={{ overflowX: 'auto' }}>
        <SessionGrid label="Gallery session" scenes={SCENES.map((l, s) => ({ id: l, label: l, state: queued.some((q) => q === s) ? 'queued' : null }))}
          tracks={TRACKS.map((l, t) => ({ id: l, label: l, playing: playing[t] !== null, muted: mute[t] }))} cell={cell}
          onLaunch={(t, s) => setQueued((q) => q.map((v, i) => (i === t ? s : v)))}
          onStop={(t) => setQueued((q) => q.map((v, i) => (i === t ? 'stop' : v)))}
          onLaunchScene={(s) => setQueued(TRACKS.map((_, t) => (HAS(t, s) ? s : 'stop')))}
          onStopAll={() => setQueued(['stop', 'stop', 'stop', 'stop'])}
          head={(tr, t) => <TrackHeader label={tr.label} detail="synth" muted={mute[t]} soloed={solo[t]} level={playing[t] !== null ? 0.6 : 0}
            onMute={(on) => setMute((m) => m.map((v, i) => (i === t ? on : v)))} onSolo={(on) => setSolo((m) => m.map((v, i) => (i === t ? on : v)))} />} />
      </div>
      <div style={{ marginTop: 16 }}>
        <ClipLanes label="Gallery arrangement with heads" lanes={TRACKS.map((l, t) => ({ id: l, label: l, muted: mute[t] }))} length={64} unitWidth={8}
          ruler={rulerMarks(64, 8)} clips={clips} playhead={beat % 64} height={52}
          laneHead={(l, t) => <TrackHeader inline label={l.label} muted={mute[t]} soloed={solo[t]} onMute={(on) => setMute((m) => m.map((v, i) => (i === t ? on : v)))} onSolo={(on) => setSolo((m) => m.map((v, i) => (i === t ? on : v)))} />} />
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>A press queues a slot; it starts on the next bar (every 4 beats here). Queued and stopping slots breathe; under Reduce Motion they hold a still dashed ring. Arrows walk the grid, Enter launches, Backspace stops the track, Shift+Enter launches the scene.</p>
    </GlassCard>
  );
}
