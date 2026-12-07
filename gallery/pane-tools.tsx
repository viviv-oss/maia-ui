// Gallery card for PaneTools (new in maia-ui): zoom control, collapsible cards, a floating bar and a pane pop-up.
import { useState, type CSSProperties } from 'react';
import { CollapseCard, DeviceFrame, Filmstrip, FloatingBar, ThumbCard, ThumbTile, GlassCard, PaneOverlay, SlideDeck, PillButton, SectionHeading, ZoomControl } from '../src/index';

const IDS = ['A', 'B', 'C'];

export function PaneToolsSection() {
  const [zoom, setZoom] = useState(1);
  const [open, setOpen] = useState<Record<string, boolean>>({ A: true, B: true, C: false });
  const [picked, setPicked] = useState<string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [deck, setDeck] = useState<number | null>(null);
  const [slide, setSlide] = useState('A');
  const at = focus ? IDS.indexOf(focus) : -1;
  const pane: CSSProperties = { position: 'relative', height: 280, overflow: 'auto', border: '1px solid var(--hairline)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 12 };
  return (
    <GlassCard variant="panel" style={{ width: '100%', maxWidth: 880 }}>
      <SectionHeading title="PaneTools" meta="zoom, fold, float and focus inside one pane" />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <ZoomControl zoom={zoom} onZoom={setZoom} />
        <PillButton size="sm" onClick={() => setOpen({ A: false, B: false, C: false })}>Collapse All</PillButton>
        <PillButton size="sm" onClick={() => setOpen({ A: true, B: true, C: true })}>Expand All</PillButton>
        <PillButton size="sm" onClick={() => setDeck(0)}>Deck</PillButton>
      </div>
      <div style={pane}>
        {IDS.map((id) => (
          <CollapseCard key={id} title={`${id} · Variant`} note="a short note" open={open[id]} onOpen={(o) => setOpen({ ...open, [id]: o })} marks={{ picked: picked.includes(id) }}
            actions={<PillButton size="sm" onClick={() => setFocus(id)}>Focus</PillButton>}>
            <div style={{ zoom }}>The variant, at {Math.round(zoom * 100)} %.</div>
          </CollapseCard>
        ))}
        <FloatingBar label="Your picks">
          {IDS.map((id) => <PillButton key={id} size="sm" pressed={picked.includes(id)} onClick={() => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])}>{id}</PillButton>)}
        </FloatingBar>
      </div>
      {deck !== null ? <SlideDeck label="Gallery deck" index={deck} onIndex={setDeck} onExit={() => setDeck(null)} slides={['Overview', ...IDS].map((t) => ({ id: t, kicker: t === 'Overview' ? 'Overview' : t, title: `${t} · Variant`, content: <p>The slide for {t}, fitted to the pane.</p> }))} /> : null}
      <PaneOverlay open={focus !== null} title={`${focus} · Variant`} onClose={() => setFocus(null)} position={`${at + 1} of ${IDS.length}`} zoom={zoom}
        onPrev={at > 0 ? () => setFocus(IDS[at - 1]) : undefined} onNext={at < IDS.length - 1 ? () => setFocus(IDS[at + 1]) : undefined}>
        Focused variant {focus}. Esc closes; ← → step.
      </PaneOverlay>
      <SectionHeading title="Frames, filmstrip, cards" meta="DeviceFrame, Filmstrip, ThumbCard" />
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 220px', maxWidth: 260 }}><DeviceFrame device="iphone"><div style={{ padding: 16 }}>An iPhone, 390 wide, scaled to fit.</div></DeviceFrame></div>
        <div style={{ flex: '1 1 300px', maxWidth: 420 }}><DeviceFrame device="ipad-744"><div style={{ padding: 24 }}>An iPad, 744 wide.</div></DeviceFrame></div>
        <div style={{ flex: '1 1 300px', maxWidth: 420 }}><DeviceFrame device="mac" title="A window"><div style={{ padding: 24 }}>A Mac window, 1440 wide.</div></DeviceFrame></div>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 16 }}>
        <div style={{ width: 200 }}><Filmstrip items={IDS.map((id) => ({ id, label: `${id} · Variant`, thumb: <ThumbTile hue={id === 'A' ? 190 : id === 'B' ? 280 : 40} width={120}>{id}</ThumbTile> }))} value={slide} onChange={setSlide} /></div>
        <div style={{ flex: 1, minWidth: 240 }}><ThumbCard thumb={<ThumbTile hue={190}>S</ThumbTile>} title="starfield: Sites" meta="starfield · layout · edited 2 min ago" selected /></div>
      </div>
    </GlassCard>
  );
}
