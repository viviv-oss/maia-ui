// maia-ui gallery card for ChainStrip (17 Dec 2026, for ozo's Voxov): a made-up vocal chain of five modules, two
// knobs each. Drag a head to reorder, switch modules off, or focus a head and press Alt+Left or Alt+Right. The
// reductions move on their own. Nothing makes sound.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, Knob, SectionHeading, VIVIV_HUES } from '../../index';
import { ChainStrip } from './ChainStrip';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const MODULES: Record<string, { name: string; knobs: string[]; gr?: boolean }> = {
  gate: { name: 'Gate', knobs: ['Threshold', 'Range'], gr: true },
  eq: { name: 'EQ', knobs: ['Low Cut', 'Air'] },
  comp: { name: 'Comp', knobs: ['Threshold', 'Ratio'], gr: true },
  deess: { name: 'De-Ess', knobs: ['Frequency', 'Range'], gr: true },
  sat: { name: 'Sat', knobs: ['Drive', 'Mix'] },
};

export function ChainStripSection() {
  const [order, setOrder] = useState(['gate', 'eq', 'comp', 'deess', 'sat']);
  const [on, setOn] = useState<Record<string, boolean>>({ gate: false, eq: true, comp: true, deess: true, sat: true });
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), 120);
    return () => clearInterval(id);
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ChainStrip" meta="Modules side by side; drag a head to reorder" />
      <div style={{ ['--accent' as string]: VIVIV_HUES[2] } as CSSProperties}>
        <ChainStrip label="Vocal Chain" onReorder={setOrder} style={{ maxWidth: 760 }}
          items={order.map((k, i) => {
            const m = MODULES[k]!;
            return {
              key: k, name: m.name, on: !!on[k], onToggle: (v: boolean) => setOn((all) => ({ ...all, [k]: v })),
              reduction: m.gr ? (on[k] ? Math.max(0, 4 + 4 * Math.sin(t / 6 + i)) : 0) : undefined,
              children: m.knobs.map((label) => <Knob key={label} label={label} value={50} min={0} max={100} size={40} display="50" onChange={() => {}} />),
            };
          })} />
      </div>
    </GlassCard>
  );
}
