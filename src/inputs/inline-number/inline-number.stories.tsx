// maia-ui gallery card for InlineNumber (new, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { GlassCard, InlineNumber, Note, SectionHeading, formatHz } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 };

export function InlineNumberSection() {
  const [freq, setFreq] = useState(1200), [gain, setGain] = useState(3.5), [q, setQ] = useState(0.71), [ms, setMs] = useState(120);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="InlineNumber" meta="drag to scrub (Shift finer), arrows step, Return or double-click to type, Delete resets" />
      <div style={ROW}>
        <InlineNumber label="Frequency" value={freq} min={20} max={20000} step={1} scale="log" format={formatHz} onChange={setFreq} />
        <InlineNumber label="Gain" value={gain} min={-18} max={18} step={0.1} unit="dB" defaultValue={0} onChange={setGain} />
        <InlineNumber label="Q" value={q} min={0.1} max={18} step={0.01} scale="log" showLabel defaultValue={0.71} onChange={setQ} />
        <InlineNumber label="Release" value={ms} min={1} max={2000} step={1} scale="log" unit="ms" showLabel onChange={setMs} />
        <InlineNumber label="Locked" value={0} min={-1} max={1} disabled showLabel onChange={() => {}} />
      </div>
      <Note>Frequency, Q and time scrub on a log scale, so every octave takes the same drag. Typing understands "1.2k".</Note>
    </GlassCard>
  );
}
