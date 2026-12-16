// maia-ui gallery card for WindowGrip (new, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { GlassCard, Note, SectionHeading, WindowGrip } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function WindowGripSection() {
  const [size, setSize] = useState({ width: 360, height: 160 });
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="WindowGrip" meta="drag the corner; arrows step 20 px, Shift 100; double-click or Enter for the default" />
      <div style={{ position: 'relative', width: size.width, height: size.height, maxWidth: '100%', border: '1px solid var(--hairline)', borderRadius: 'var(--radius-row)', display: 'grid', placeItems: 'center', color: 'var(--ink-dim)', fontFamily: 'var(--mono)' }}>
        {size.width} x {size.height}
        <WindowGrip width={size.width} height={size.height} min={{ width: 200, height: 100 }} max={{ width: 720, height: 360 }}
          defaultSize={{ width: 360, height: 160 }} onResize={setSize} />
      </div>
      <Note>For a window that draws its own frame, like a plugin's editor: the grip reports the size, and the app asks its host for it. ResizeGrip is the one-edge version for panels.</Note>
    </GlassCard>
  );
}
