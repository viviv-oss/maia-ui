// Gallery card for BypassButton. Silent.
import { useState, type CSSProperties } from 'react';
import { BypassButton, GlassCard, SectionHeading } from '../../index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
export function BypassButtonSection() {
  const [on, setOn] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="BypassButton" meta="quiet when off; lit amber and saying Bypassed when on. The rightmost item of a plugin header" />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <BypassButton on={on} onChange={setOn} />
        <BypassButton on onChange={() => {}} />
        <BypassButton on={false} onChange={() => {}} compact />
      </div>
    </GlassCard>
  );
}
