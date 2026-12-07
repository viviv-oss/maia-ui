// Gallery card for Workbench and ReadoutStrip (built for starfield's Streams page): a 16:9 hero beside an inspector
// that stacks when the workbench itself is narrow (drag the window narrower), and the health strip under the hero.
import { useState, type CSSProperties } from 'react';
import { GlassCard, Readout, ReadoutStrip, SectionHeading, Select, Tabs, Toggle, Workbench } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 1100 };
const STAGE: CSSProperties = { aspectRatio: '16 / 9', borderRadius: 10, border: '1px solid var(--hairline-soft)', background: 'radial-gradient(circle at 30% 40%, #2a2240, #050507 70%)' };

export function WorkbenchSection() {
  const [tab, setTab] = useState<'picture' | 'overlays'>('picture');
  const [on, setOn] = useState(true);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Workbench" meta="hero + inspector (stacks under 760 px of its own width) · ReadoutStrip" />
      <Workbench label="Demo stream"
        stage={<div style={STAGE} role="img" aria-label="A preview" />}
        below={<ReadoutStrip label="Health">
          <Readout label="Bitrate" value="6.0 Mb/s" note="of 6 Mb/s" meter={1} wide />
          <Readout label="Audio" value="-24.4 dB" meter={0.6} wide />
          <Readout label="Page" value="60 fps" />
          <Readout label="Encoder" value="42 fps ×1.43" />
          <Readout label="CPU" value="61.8%" />
          <Readout label="Picture" value="near black" tone="warn" />
        </ReadoutStrip>}
        inspector={<>
          <Tabs label="Inspector" value={tab} onChange={setTab} wide tabs={[{ value: 'picture', label: 'Picture' }, { value: 'overlays', label: 'Overlays' }]} />
          {tab === 'picture'
            ? <Select label="Theme" layout="stack" value="d" options={[{ value: 'd', label: 'D · Terminal' }]} onChange={() => {}} />
            : <Toggle label="Now playing" description="the title and what is up next" checked={on} onChange={setOn} />}
        </>} />
    </GlassCard>
  );
}
