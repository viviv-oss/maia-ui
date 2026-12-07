// Gallery card for BottomTabBar (new in maia-ui): a phone's glyph-first bottom bar.
import { useState } from 'react';
import { BottomTabBar, GlassCard, SectionHeading } from '../src/index';

const dot = (n: number) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r={4 + n * 2} /></svg>;
export function BottomTabBarSection() {
  const [v, setV] = useState('needs');
  return (
    <section>
      <SectionHeading title="Bottom tab bar" meta="BottomTabBar" />
      <GlassCard variant="panel"><div style={{ maxWidth: 390 }}><BottomTabBar label="Gallery screens" value={v} onChange={setV} tabs={[{ id: 'needs', label: 'Needs', icon: dot(0), badge: 5 }, { id: 'sites', label: 'Sites', icon: dot(1) }, { id: 'traffic', label: 'Traffic', icon: dot(2) }]} /></div></GlassCard>
    </section>
  );
}
