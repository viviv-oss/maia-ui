// Gallery card for LoopRing (new in maia-ui, not in merope; in the style of merope's scope @ snapshot/flow-engine):
// four made-up loop tracks as rings and as strips, one per state, with a moving playhead.
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Segmented } from '../src/index';
import { LoopRing, type LoopRingState } from '../src/components/LoopRing';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const TRACKS: { state: LoopRingState; colour: string; len: number }[] = [
  { state: 'playing', colour: 'var(--track-7)', len: 2.0 },
  { state: 'overdub', colour: 'var(--track-2)', len: 4.0 },
  { state: 'recording', colour: 'var(--track-4)', len: 3.0 },
  { state: 'stopped', colour: 'var(--track-10)', len: 2.0 },
];

function fakePeaks(seed: number, n = 160) {
  const lo = new Float32Array(n), hi = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = 0.15 + 0.7 * Math.abs(Math.sin(i / (5 + seed) + seed)) * (i % 16 < 3 ? 1 : 0.55); hi[i] = a; lo[i] = -a * 0.9; }
  return { lo, hi, count: n };
}

export function LoopRingSection() {
  const [variant, setVariant] = useState<'ring' | 'strip'>('ring');
  const t0 = useRef(performance.now());
  const peaks = useMemo(() => TRACKS.map((_, i) => fakePeaks(i)), []);
  const pos = (len: number) => () => ((performance.now() - t0.current) / 1000 / len) % 1;
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="LoopRing" meta="a loop track as a ring or a strip, with a playhead" />
      <Segmented label="Shape" showLabel value={variant} options={[{ value: 'ring', label: 'Ring' }, { value: 'strip', label: 'Strip' }]} onChange={(v) => setVariant(v as 'ring' | 'strip')} />
      <div style={{ display: variant === 'ring' ? 'flex' : 'grid', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
        {TRACKS.map((t, i) => (
          <LoopRing key={i} label={`Track ${i + 1}`} detail={`${t.len} s`} state={t.state} colour={t.colour} variant={variant} size={variant === 'ring' ? 104 : 36}
            peaks={() => (t.state === 'recording' ? { ...peaks[i]!, count: Math.floor(peaks[i]!.count * pos(t.len)()) } : peaks[i]!)}
            position={pos(t.len)} progress={t.state === 'recording' ? pos(t.len) : undefined} />
        ))}
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>Playing, overdubbing, recording (the arc grows to the length) and stopped. Reduce Motion and Calm visuals slow it to 4 frames a second with no tail; Performance mode draws 2 with no glow.</p>
    </GlassCard>
  );
}
