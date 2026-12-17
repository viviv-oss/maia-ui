// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// maia-ui gallery card for DecayView: an echo's repeats into a reverb, after one hit. main.tsx lists it in SECTIONS.
import { useMemo, useState, type CSSProperties } from 'react';
import { DecayView, GlassCard, Knob, Note, SectionHeading, vivivHue } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function DecayViewSection() {
  const [time, setTime] = useState(0.375);
  const [fb, setFb] = useState(0.5);
  const [decay, setDecay] = useState(2.5);
  const span = Math.max(3, decay * 1.3);
  const series = useMemo(() => {
    const n = 300, E = new Float64Array(n), V = new Float64Array(n), dt = span / (n - 1);
    for (let k = 1; k * time < span; k++) { const i = Math.round((k * time) / dt); for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) E[j] = Math.max(E[j]!, fb ** (k - 1) * (1 - Math.abs(j - i) / 3)); }
    for (let i = 0; i < n; i++) { const t = i * dt; V[i] = 0.5 * Math.min(1, t / 0.08) * Math.exp((-6.91 * t) / decay); }
    return [{ id: 'echo', label: 'Echo', hue: vivivHue(0), values: E }, { id: 'verb', label: 'Verb', hue: vivivHue(2), values: V }];
  }, [time, fb, decay, span]);
  return (
    <GlassCard style={CARD}>
      <SectionHeading title="DecayView" />
      <Note>What you'll hear after one hit: Echo's repeats and Verb's tail on one time axis, in dB. The playhead stills under Reduce Motion.</Note>
      <DecayView label={`After one hit: repeats every ${Math.round(time * 1000)} ms and a ${decay.toFixed(1)} s tail`} series={series} span={span} />
      <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-3)' }}>
        <Knob label="Time" value={time} min={0.05} max={1} step={0.005} display={`${Math.round(time * 1000)} ms`} onChange={setTime} />
        <Knob label="Feedback" value={fb} min={0} max={0.95} step={0.01} display={`${Math.round(fb * 100)} %`} onChange={setFb} />
        <Knob label="Decay" value={decay} min={0.3} max={10} step={0.1} display={`${decay.toFixed(1)} s`} onChange={setDecay} />
      </div>
    </GlassCard>
  );
}
