// maia-ui gallery card for Param, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { ControlGrid, GlassCard, Param, SectionHeading, type ParamDisplay } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function ParamSection() {
  const [v, setV] = useState({ glow: 0.4, drift: 0.2, speed: 1, warp: 0.65, grain: 0.1, hue: 210 });
  const set = (k: keyof typeof v) => (n: number) => setV({ ...v, [k]: n });
  const [mode, setMode] = useState<ParamDisplay>('slider');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Param and ControlGrid" meta="Sliders / Dials" />
      <ControlGrid title="Engine" columns="auto" minColumn={180} display={mode} onDisplay={setMode}>
        <Param label="Glow" value={v.glow} min={0} max={1} step={0.01} defaultValue={0.4} format={(n) => `${Math.round(n * 100)}%`} onChange={set('glow')} />
        <Param label="Drift" value={v.drift} min={0} max={1} step={0.01} defaultValue={0.2} onChange={set('drift')} />
        <Param label="Speed" value={v.speed} min={0.25} max={4} step={0.05} defaultValue={1} unit="×" onChange={set('speed')} />
        <Param label="Warp" value={v.warp} min={0} max={1} step={0.01} defaultValue={0.5} onChange={set('warp')} />
        <Param label="Grain" value={v.grain} min={0} max={1} step={0.01} defaultValue={0} onChange={set('grain')} />
        <Param label="Hue" value={v.hue} min={0} max={360} step={1} defaultValue={210} unit="°" onChange={set('hue')} />
      </ControlGrid>
      <p style={{ color: 'var(--ink-faint)', fontSize: 11, marginTop: 10 }}>Drag up or right to raise (dials take both axes and the wheel); Shift is ten times finer; double-click resets; arrows, Page Up/Down and Home/End work too.</p>
    </GlassCard>
  );
}
