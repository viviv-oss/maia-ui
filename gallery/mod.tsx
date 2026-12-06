// Gallery card for ModMeter and LfoScope (new in maia-ui, in the style of merope's hairline slider @
// snapshot/flow-engine): a knob under a made-up LFO, the shapes it can draw, and a still switch (Reduce Motion does the
// same on its own).
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, Param, SectionHeading, Toggle } from '../src/index';
import { LfoScope, ModMeter } from '../src/components/Mod';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const N = 65;
const SHAPES: { name: string; f: (p: number) => number }[] = [
  { name: 'sine', f: (p) => Math.sin(2 * Math.PI * p) },
  { name: 'triangle', f: (p) => (p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4) },
  { name: 'saw up', f: (p) => 2 * p - 1 },
  { name: 'square', f: (p) => (p < 0.5 ? 1 : -1) },
  { name: 'steps', f: (p) => [0.8, -0.2, 0.4, -0.9][Math.min(3, Math.floor(p * 4))]! },
];

export function ModSection() {
  const [knob, setKnob] = useState(0.5);
  const [on, setOn] = useState(true);
  const [still, setStill] = useState(false);
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!on || still) return;
    const t0 = performance.now();
    const id = setInterval(() => setPhase(((performance.now() - t0) / 2000) % 1), 33);
    return () => clearInterval(id);
  }, [on, still]);
  const depth = 0.3;
  const value = Math.min(1, Math.max(0, knob + depth * Math.sin(2 * Math.PI * phase)));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ModMeter and LfoScope" meta="where an LFO has a knob now, and its shape" />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <Toggle label="LFO on" checked={on} onChange={setOn} />
        <Toggle label="Still" checked={still} onChange={setStill} />
      </div>
      <div style={{ maxWidth: 320, marginTop: 12 }}>
        <Param variant="slider" label="Filter drop" min={0} max={1} step={0.01} value={knob} defaultValue={0.5} format={() => `${Math.round((on ? value : knob) * 100)}%`} onChange={setKnob} />
        <ModMeter label="Filter drop" base={knob} value={value} on={on} still={still || undefined} span={[knob - depth, knob + depth]} caption={on ? '1 LFO' : 'off'} />
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
        {SHAPES.map((s) => (
          <LfoScope key={s.name} label={`LFO shape: ${s.name}`} points={Array.from({ length: N }, (_, i) => s.f(i / (N - 1)))} phase={phase} off={!on} still={still || undefined} />
        ))}
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>The tick is the knob, the band is where the LFO can take it, the dot is where it is now. Still (or Reduce Motion) keeps the band and drops the moving dot.</p>
    </GlassCard>
  );
}
