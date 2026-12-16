// maia-ui gallery card for OutputScope, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { OutputScope, outputScopeCost, type ScopePalette, Toggle, GlassCard, PillButton, SectionHeading } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 };

const SCOPE_PALETTE: ScopePalette = { stops: ['#8fb3ff', '#c79bff', '#ff9bd2', '#ffc97a'], core: '#f6f6f3' };

/** A detuned saw through a sweeping filter with a slow swell, so every view has something to show (quiet passages
 *  included: the wave auto-scales). Made only when Play is pressed. */
function useDemoTone() {
  const [an, setAn] = useState<AnalyserNode | null>(null);
  const [ctx, setCtx] = useState<AudioContext | null>(null);
  const start = () => {
    const c = new AudioContext();
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(), a = c.createAnalyser();
    const lfo = c.createOscillator(), lg = c.createGain(), sw = c.createOscillator(), sg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 110; o2.type = 'sawtooth'; o2.frequency.value = 110.6;
    f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 6;
    lfo.frequency.value = 0.2; lg.gain.value = 700; lfo.connect(lg).connect(f.frequency);
    v.gain.value = 0.06; sw.frequency.value = 0.07; sg.gain.value = 0.055; sw.connect(sg).connect(v.gain);
    a.fftSize = 2048;
    o.connect(f); o2.connect(f); f.connect(v).connect(a).connect(c.destination);
    [o, o2, lfo, sw].forEach((n) => n.start());
    setCtx(c); setAn(a);
  };
  const stop = () => { setCtx(null); setAn(null); }; // the effect below closes the old context
  useEffect(() => () => { if (ctx && ctx.state !== 'closed') void ctx.close(); }, [ctx]);
  return { an, playing: !!an, start, stop };
}

export function OutputScopeSection() {
  const tone = useDemoTone();
  const [perf, setPerf] = useState(false);
  const [cost, setCost] = useState('');
  useEffect(() => {
    if (!tone.playing) return;
    const id = setInterval(() => setCost(outputScopeCost().map((c) => `${c.label}: ${c.ms} ms × ${c.fps} fps`).join(' · ')), 1000);
    return () => clearInterval(id);
  }, [tone.playing]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="OutputScope" meta="wave (auto-scaled, triggered, peak and RMS) · spectrum (log, peak hold) · both · waterfall; 30 fps cap, pauses offscreen" />
      <div style={{ ...ROW, marginBottom: 12 }}>
        <PillButton size="md" pressed={tone.playing} onClick={tone.playing ? tone.stop : tone.start}>{tone.playing ? 'Stop tone' : 'Play a quiet tone'}</PillButton>
        <Toggle label="Performance mode" description="One plain line at 8 fps, no glow" checked={perf} onChange={setPerf} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        <OutputScope label="Output" caption="Output" live={tone.playing} sources={() => [tone.an]} height={180} palette={SCOPE_PALETTE} performance={perf} resizable storageKey="maia-gallery:scope" />
        <OutputScope label="Compact output" live={tone.playing} sources={() => [tone.an]} height={56} views={['wave', 'spectrum']} performance={perf} />
      </div>
      {cost ? <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-xs)', marginTop: 10 }}>Draw cost: {cost}</p> : null}
    </GlassCard>
  );
}
