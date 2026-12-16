// maia-ui gallery card for SampleWave (ozo port, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, Note, PillButton, SectionHeading } from '../../index';
import { SampleWave } from './SampleWave';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 10 };

/** A made-up one-second pluck with a little noise on the attack. */
const PLUCK = (() => {
  const n = 48000, d = new Float32Array(n);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) d[i] = (Math.sin(i / 18) * 0.8 + (i < 2400 ? rnd() * 0.4 : 0)) * Math.exp(-i / 14000);
  return [d];
})();

const SLICES = [1, 2, 3, 4, 5, 6, 7].map((i) => i / 8);

export function SampleWaveSection() {
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState({ a: 0.3, b: 0.6 });
  // Made-up motion: the loop glides back and forth only while Play is pressed.
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => { const s = performance.now() / 1500; setLoop({ a: 0.3 + 0.1 * Math.sin(s), b: 0.6 + 0.15 * Math.sin(s * 0.7) }); }, 120);
    return () => clearInterval(t);
  }, [playing]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SampleWave" meta="ozo port: a sample's waveform with region, loop and slice marks" />
      <div style={ROW}>
        <PillButton pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? 'Stop' : 'Play the loop'}</PillButton>
      </div>
      <SampleWave label="Pluck · root A2 · 1.00 s" channels={PLUCK} start={0.05} end={0.9} loop loopStart={loop.a} loopEnd={loop.b} />
      <div style={{ height: 12 }} />
      <SampleWave label="Pluck · reversed · 8 slices" channels={PLUCK} start={0} end={1} slices={SLICES} reverse height={90} />
      <Note>A still picture: it redraws only when its values or its size change. Slices show instead of the loop marks; reversed, everything mirrors.</Note>
    </GlassCard>
  );
}
