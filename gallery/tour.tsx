// Gallery card for Tour (new in maia-ui): a short, optional guided tour over the page's real controls.
import { useState, type CSSProperties } from 'react';
import { GlassCard, PillButton, SectionHeading, Toggle, Tour } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function TourSection() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Tour" meta="a ring and a card, one control at a time; nothing is blocked" />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <PillButton size="sm" onClick={() => { setOn(false); setOpen(true); }}>Start the tour</PillButton>
        <div id="tour-demo-switch"><Toggle label="Lights" checked={on} onChange={setOn} /></div>
        <PillButton size="sm" id="tour-demo-more">More</PillButton>
      </div>
      <Tour label="Gallery tour" open={open} onClose={() => setOpen(false)} steps={[
        { target: '#tour-demo-switch', title: 'Switch the lights on', body: 'The step waits for you, then moves on.', done: on },
        { target: '#tour-demo-more', title: 'More is here', body: 'An ordinary step, with Back and Next.' },
        { title: 'That is all', body: 'A step with no control sits in the middle.' },
      ]} />
    </GlassCard>
  );
}
