// maia-ui gallery card for HarmonicsEditor (ozo port, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { GlassCard, Note, SectionHeading, Slider } from '../../index';
import { HARMONIC_SHAPES, HarmonicsEditor, firstPastNyquist, type HarmonicsSide } from './HarmonicsEditor';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 10 };
const PARTIALS = 32;

export function HarmonicsEditorSection() {
  const [a, setA] = useState(() => HARMONIC_SHAPES.Saw(PARTIALS));
  const [b, setB] = useState(() => HARMONIC_SHAPES.Square(PARTIALS));
  const [side, setSide] = useState<HarmonicsSide>('a');
  const [count, setCount] = useState(24);
  const [morph, setMorph] = useState(0.3);
  const [top, setTop] = useState(1200);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="HarmonicsEditor" meta="ozo port: two drawn spectra, A and B, the other one as a ghost" />
      <div style={ROW}>
        <div style={{ width: 180 }}><Slider label="Partials" value={count} min={1} max={PARTIALS} step={1} display={String(count)} onChange={setCount} /></div>
        <div style={{ width: 180 }}><Slider label="Morph" value={morph} min={0} max={1} step={0.01} display={`${Math.round(morph * 100)}%`} onChange={setMorph} /></div>
        <div style={{ width: 180 }}><Slider label="Top note" value={top} min={200} max={4000} step={10} display={`${top} Hz`} onChange={setTop} /></div>
      </div>
      <HarmonicsEditor a={a} b={b} side={side} onSideChange={setSide} count={count} morph={morph}
        nyquistFrom={firstPastNyquist(top, 48000)} onChange={(s, v) => (s === 'a' ? setA(v) : setB(v))} />
      <Note>From ozo's additive synth. Draw across the bars, or tab in and use the arrows. Raise the top note to see the Nyquist note.</Note>
    </GlassCard>
  );
}
