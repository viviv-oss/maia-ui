// StepSlider is new in maia-ui (15 Dec 2026).
// Gallery card for StepSlider: a discrete slider over named stops, beside the hairline Slider it matches; with stop
// names, bare, and disabled. Tab to one to see the spectrum focus ring; arrows, PageUp/PageDown, Home/End, or press the track.
import { useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Slider } from '../src/index';
import { StepSlider } from '../src/components/StepSlider';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ROW: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 24, alignItems: 'start' };
const EFFORT = [
  { value: 'off', label: 'Off' }, { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'max', label: 'Max' },
] as const;
const QUALITY = [{ value: 'draft', label: 'Draft' }, { value: 'good', label: 'Good' }, { value: 'best', label: 'Best' }] as const;
type Effort = (typeof EFFORT)[number]['value'];
type Quality = (typeof QUALITY)[number]['value'];

export function StepSliderSection() {
  const [effort, setEffort] = useState<Effort>('medium');
  const [quality, setQuality] = useState<Quality>('good');
  const [level, setLevel] = useState(0.6);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="StepSlider" meta="a discrete slider over named stops: the hairline track, one dot per stop, the spectrum ring on focus" />
      <div style={ROW}>
        <StepSlider label="Effort" steps={EFFORT} value={effort} onChange={setEffort} />
        <StepSlider label="Effort, with stop names" steps={EFFORT} value={effort} onChange={setEffort} showLabels />
        <Slider label="Beside a Slider" value={level} min={0} max={1} step={0.01} display={`${Math.round(level * 100)}%`} onChange={setLevel} />
      </div>
      <SectionHeading title="Ways to use it" meta="three stops, bare (the label hidden, still named), and disabled" />
      <div style={ROW}>
        <StepSlider label="Quality" steps={QUALITY} value={quality} onChange={setQuality} showLabels />
        <StepSlider label="Quality, bare" steps={QUALITY} value={quality} onChange={setQuality} showLabels hideLabel />
        <StepSlider label="Disabled" steps={EFFORT} value="low" onChange={() => {}} disabled showLabels />
      </div>
    </GlassCard>
  );
}
