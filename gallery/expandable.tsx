// Gallery card for Expandable (new in maia-ui, 15 Dec 2026): two pictures in a grid; press one to grow it in place.
import { Expandable, GlassCard, SectionHeading } from '../src/index';
import '../src/styles/expandable.css';

const svg = (hue: number) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><defs><linearGradient id="g"><stop offset="0" stop-color="hsl(${hue},60%,35%)"/><stop offset="1" stop-color="hsl(${hue + 60},60%,20%)"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/></svg>`)}`;

export function ExpandableSection() {
  return (
    <GlassCard>
      <SectionHeading title="Expandable" meta="press a picture to grow it in place; a sheet on phones" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        <Expandable src={svg(260)} alt="A violet gradient" width={640} height={400} caption="violet" />
        <Expandable src={svg(10)} alt="A coral gradient" width={640} height={400} caption="coral" />
      </div>
    </GlassCard>
  );
}
