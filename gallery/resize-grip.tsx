// Gallery card for ResizeGrip (new in maia-ui): a panel whose height you drag from its top edge, or set with the arrows.
import { useState } from 'react';
import { GlassCard, ResizeGrip, SectionHeading } from '../src/index';

export function ResizeGripSection() {
  const [h, setH] = useState(160);
  return (
    <section>
      <SectionHeading title="ResizeGrip" />
      <GlassCard>
        <div style={{ height: 40 }} />
        <div id="grip-demo" style={{ position: 'relative', height: h, border: '1px solid var(--hairline)', borderRadius: 12, padding: 12, boxSizing: 'border-box' }}>
          <ResizeGrip label="Resize the demo panel" edge="top" value={h} min={80} max={320} defaultValue={160} onChange={setH} controls="grip-demo" />
          <p className="muted" style={{ margin: 0 }}>{h} px tall. Drag the top edge, or focus it and use the arrows; double-click puts it back.</p>
        </div>
      </GlassCard>
    </section>
  );
}
