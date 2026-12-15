// maia-ui gallery card for StepPads, moved here from gallery/main.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, Meter, Note, PillButton, SectionHeading, StepPads } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const PAD_LANES = [
  { id: 'p1', label: 'Pulse 1', color: '#8fb3ff' },
  { id: 'p2', label: 'Pulse 2', color: '#8affc1' },
  { id: 'tri', label: 'Triangle', color: '#ffc97a' },
  { id: 'nz', label: 'Noise', color: '#f6f6f3' },
];

export function StepPadsSection() {
  const [steps, setSteps] = useState<number[][]>(() => PAD_LANES.map((_, i) => Array.from({ length: 16 }, (_, s) => ((s + i) % (i + 3) === 0 ? 1 : 0))));
  const [now, setNow] = useState(0);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => setNow((n) => (n + 1) % 16), 150);
    return () => window.clearInterval(t);
  }, [run]);
  const toggle = (lane: string, step: number) =>
    setSteps((all) => all.map((row, i) => (PAD_LANES[i]!.id === lane ? row.map((v, s) => (s === step ? (v ? 0 : 1) : v)) : row)));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Step pads & VU" meta="new" />
      <div style={{ display: 'flex', gap: 18, alignItems: 'stretch' }}>
        <StepPads label="Gallery pattern" lanes={PAD_LANES.map((l, i) => ({ ...l, steps: steps[i]! }))} playhead={run ? now : null} onToggle={toggle} />
        <div style={{ display: 'flex', gap: 6, height: 140 }}>
          {PAD_LANES.map((l, i) => <Meter key={l.id} label={`${l.label} level`} orientation="vertical" value={run && steps[i]![now] ? 0.9 : 0.15} peak={0.9} />)}
        </div>
      </div>
      <div style={{ marginTop: 12 }}><PillButton size="sm" pressed={run} onClick={() => setRun((r) => !r)}>{run ? 'Stop' : 'Run playhead'}</PillButton></div>
      <Note>Arrows move between pads, Space or Enter presses one. Without onToggle the grid is read-only. The vertical Meter is a channel VU.</Note>
    </GlassCard>
  );
}
