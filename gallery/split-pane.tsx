// Gallery card for SplitPane (new in maia-ui): two panes side by side or stacked, a divider to drag or move with keys.
import { useState, type CSSProperties } from 'react';
import { GlassCard, PillButton, SectionHeading, Segmented, SplitPane, type SplitOrientation } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const PANE: CSSProperties = { padding: 12, fontSize: 12, color: 'var(--ink-dim)', height: '100%' };

export function SplitPaneSection() {
  const [o, setO] = useState<SplitOrientation>('row');
  const [r, setR] = useState(0.5);
  const [swap, setSwap] = useState(false);
  const a = <div style={PANE}><strong style={{ color: 'var(--ink)' }}>Grid</strong><p>Pane one. Focus the divider and use the arrows (Shift for big steps), Home, End, Enter.</p></div>;
  const b = <div style={PANE}><strong style={{ color: 'var(--ink)' }}>Timeline</strong><p>Pane two. Double-click the divider to centre it.</p></div>;
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SplitPane" meta="two panes, side by side or stacked, with a divider" />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Split" value={o} options={[{ value: 'row', label: 'Side by side' }, { value: 'column', label: 'Stacked' }]} onChange={(v) => setO(v as SplitOrientation)} />
        <PillButton size="sm" pressed={swap} onClick={() => setSwap(!swap)}>Swap</PillButton>
      </div>
      <div style={{ height: 220, border: '1px solid var(--hairline)', borderRadius: 12 }}>
        <SplitPane label="Gallery split" orientation={o} ratio={r} onRatio={setR} first={swap ? b : a} second={swap ? a : b}
          firstLabel={swap ? 'Timeline' : 'Grid'} secondLabel={swap ? 'Grid' : 'Timeline'} />
      </div>
    </GlassCard>
  );
}
