// maia-ui gallery card for HoloScope and HoloClip (ozo ports, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, HoloClip, HoloScope, Note, PillButton, SectionHeading } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 10 };

/** A detuned saw through a sweeping resonant filter, made only when Play is pressed. */
function useTone() {
  const [an, setAn] = useState<AnalyserNode | null>(null);
  const [ctx, setCtx] = useState<AudioContext | null>(null);
  const start = () => {
    const c = new AudioContext(), o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(), a = c.createAnalyser();
    const lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 110; o2.type = 'sawtooth'; o2.frequency.value = 110.7;
    f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 8; lfo.frequency.value = 0.25; lg.gain.value = 800;
    lfo.connect(lg).connect(f.frequency); v.gain.value = 0.05; a.fftSize = 2048;
    o.connect(f); o2.connect(f); f.connect(v).connect(a).connect(c.destination);
    [o, o2, lfo].forEach((n) => n.start());
    setCtx(c); setAn(a);
  };
  const stop = () => { setCtx(null); setAn(null); }; // the effect below closes the old context
  useEffect(() => () => { if (ctx && ctx.state !== 'closed') void ctx.close(); }, [ctx]);
  return { an, playing: !!an, start, stop };
}

const CLIP = (() => {
  const n = 48000, l = new Float32Array(n);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let k = 0; k < 8; k++) { const at = (k * n) / 8, amp = k % 4 === 0 ? 0.9 : 0.5; for (let i = 0; i < n / 8; i++) l[at + i] = rnd() * amp * Math.exp(-i / (k % 2 ? 900 : 2400)); }
  return [l];
})();

export function HoloScopeSection() {
  const tone = useTone();
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="HoloScope and HoloClip" meta="ozo port: the Holo dress for OutputScope and ClipView" />
      <div style={ROW}>
        <PillButton pressed={tone.playing} onClick={tone.playing ? tone.stop : tone.start}>{tone.playing ? 'Stop' : 'Play a tone'}</PillButton>
      </div>
      <HoloScope label="Output" live={tone.playing} sources={() => [tone.an]} height={220} defaultView="both" />
      <div style={{ ...ROW, marginTop: 12 }}>
        <div style={{ width: 240 }}><HoloScope label="robor output" live={tone.playing} sources={() => [tone.an]} height={56} readout={false} /></div>
        <span style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>An instrument card's preview: wave and spectrum only.</span>
      </div>
      <HoloClip label="A break, eight slices" channels={CLIP} markers={[1, 2, 3, 4, 5, 6, 7].map((i) => i / 8)} height={110} />
      <Note>From ozo's Instruments page and break builder. Press Play to see it move; it stays still and costs nothing while silent.</Note>
    </GlassCard>
  );
}
