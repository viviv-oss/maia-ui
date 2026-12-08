// Gallery card for BottomPanel (new in maia-ui): a panel across the foot of the page, in columns.
import { useSyncExternalStore } from 'react';
import { BottomColumn, BottomPanel, GlassCard, PillButton, SectionHeading, bottomPanel } from '../src/index';

const panel = bottomPanel('gallery.bottom.v1', { open: false });

export function BottomPanelSection() {
  const s = useSyncExternalStore(panel.subscribe, panel.get, panel.get);
  return (
    <GlassCard variant="panel" style={{ width: '100%', maxWidth: 880 }}>
      <SectionHeading title="Bottom panel" meta="BottomPanel" />
      <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '0 0 12px' }}>Opens across the foot of the view. Dock, undock, collapse to a strip, drag the top edge for its height.</p>
      <PillButton onClick={() => panel.toggle()} pressed={s.open}>{s.open ? 'Close the panel' : 'Open the panel'}</PillButton>
      <BottomPanel store={panel} label="Gallery panel" title="Gallery panel" strip={<span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>two columns</span>}>
        <BottomColumn title="First" width={260}><p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>A list goes here.</p></BottomColumn>
        <BottomColumn title="Second" grow width={260}><p style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Its controls go here.</p></BottomColumn>
      </BottomPanel>
    </GlassCard>
  );
}
