// Gallery card for the hardware Slider (new in maia-ui, 15 Dec 2026): the universal slider made the Dial's way, plain
// and in each brand (the same component, only tokens change), vertical, filled from the middle, and beside the Dial.
import { useState, type CSSProperties } from 'react';
import { BRANDS, Captioned, Dial, GlassCard, SectionHeading, Slider, brandStyle } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ROW: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 18, alignItems: 'end' };

export function SliderSection() {
  const [v, setV] = useState(62);
  const [pan, setPan] = useState(-0.3);
  const [lvl, setLvl] = useState(0.7);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Slider, the Dial's way" meta='Slider look="hardware": a glowing fill along a recessed groove, a raised thumb; drag (Shift finer), wheel, keys, double-click or Delete resets' />
      <div style={ROW}>
        {BRANDS.map((b) => (
          <div key={b.id} style={{ ...brandStyle(b.tokens), display: 'grid', gap: 10 }}>
            <Slider look="hardware" label={b.name} value={v} min={0} max={100} step={1} defaultValue={62} display={`${v}%`} onChange={setV} />
          </div>
        ))}
      </div>
      <SectionHeading title="Ways to use it" meta="origin fills from the middle; vertical stands it up; the line look is the old hairline slider" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
        <div style={{ width: 220 }}><Slider look="hardware" label="Pan" value={pan} min={-1} max={1} step={0.01} origin={0} defaultValue={0} display={pan === 0 ? 'Centre' : `${Math.round(Math.abs(pan) * 100)} ${pan < 0 ? 'L' : 'R'}`} onChange={setPan} /></div>
        <Slider look="hardware" orientation="vertical" label="Level" value={lvl} min={0} max={1} step={0.01} defaultValue={0.7} display={`${Math.round(lvl * 100)}`} onChange={setLvl} />
        <div style={{ ...brandStyle(BRANDS[1].tokens), display: 'flex', gap: 20, alignItems: 'center' }}>
          <Captioned word="Dial"><Dial label="Level, as a dial" value={Math.round(lvl * 100)} onChange={(x) => setLvl(x / 100)} defaultValue={70} /></Captioned>
          <Slider look="hardware" orientation="vertical" label="Holo level" value={lvl} min={0} max={1} step={0.01} defaultValue={0.7} display={`${Math.round(lvl * 100)}`} onChange={setLvl} />
        </div>
        <div style={{ width: 220 }}><Slider label="Line look" value={v} min={0} max={100} step={1} display={`${v}%`} onChange={setV} /></div>
        <div style={{ width: 220 }}><Slider look="hardware" label="Disabled" value={40} min={0} max={100} disabled onChange={() => {}} /></div>
      </div>
    </GlassCard>
  );
}
