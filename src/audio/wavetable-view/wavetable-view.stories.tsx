// maia-ui gallery card for WavetableView (ozo port, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, Note, Segmented, SectionHeading, Slider } from '../../index';
import { WavetableView } from './WavetableView';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 10 };
const SIZE = 512, FRAMES = 64;

/** A made-up demo table, built in code: each frame a sum of sines whose recipe sweeps across the table. */
function makeTable(kind: 'morph' | 'pulse'): Float32Array[] {
  return Array.from({ length: FRAMES }, (_, f) => {
    const p = f / (FRAMES - 1), out = new Float32Array(SIZE);
    for (let k = 1; k <= 24; k++) {
      // morph: a sine growing into a saw; pulse: a square narrowing to a spike.
      const amp = kind === 'morph' ? (k === 1 ? 1 : p / k) : (2 / (Math.PI * k)) * Math.sin(Math.PI * k * (0.5 - 0.44 * p));
      for (let i = 0; i < SIZE; i++) out[i] = out[i]! + amp * Math.sin((2 * Math.PI * k * i) / SIZE);
    }
    const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
    return out.map((v) => v / peak);
  });
}

export function WavetableViewSection() {
  const [kind, setKind] = useState<'morph' | 'pulse'>('morph');
  const [position, setPosition] = useState(0.35);
  const frames = useMemo(() => makeTable(kind), [kind]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="WavetableView" meta="ozo port: the frame at the position, the table faint behind it" />
      <div style={ROW}>
        <Segmented label="Table" value={kind} onChange={setKind} options={[{ value: 'morph', label: 'Sine to saw' }, { value: 'pulse', label: 'Narrowing pulse' }]} />
        <div style={{ width: 220 }}>
          <Slider label="Position" value={position} min={0} max={1} step={0.01} display={`${Math.round(position * 100)}%`} onChange={setPosition} />
        </div>
      </div>
      <WavetableView frames={frames} position={position} name={kind === 'morph' ? 'Sine to saw' : 'Narrowing pulse'} />
      <Note>From ozo's wavetable synth. It takes the frames as data and draws nothing on its own: move Position to redraw.</Note>
    </GlassCard>
  );
}
