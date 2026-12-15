// Gallery card for PanelLayer and FloatPanel (new in maia-ui, not in merope @ snapshot/flow-engine): open a few panels
// over the gallery, drag them into each other (they give way, never overlap), dock them to an edge, drop one header on
// another for tabs. Narrow the window under 600 px and they become one bottom sheet. The band is a protected region.
import { useRef, useState, type CSSProperties } from 'react';
import { FloatPanel, GlassCard, PanelLayer, PillButton, SectionHeading, Slider, Toggle, usePanels, useProtectedRegion, useSafeRegion } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880, marginBottom: 'var(--space-5)' };
const BAND: CSSProperties = { position: 'fixed', top: 0, left: 0, right: 0, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'rgba(124, 243, 255, 0.10)', borderBottom: '1px dashed var(--viviv-ecto, #7cf3ff)', fontSize: 12, color: 'var(--ink-dim)', zIndex: 65, pointerEvents: 'none' };

function Band() {
  const ref = useRef<HTMLDivElement>(null);
  useProtectedRegion(ref, 'top');
  return <div ref={ref} style={BAND}>A protected band: no panel goes over it</div>;
}

function Controls() {
  const panels = usePanels();
  const region = useSafeRegion();
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {(['mixer', 'notes', 'meters'] as const).map((id) => (
          <PillButton key={id} aria-pressed={panels.isOpen(id)} onClick={() => panels.toggle(id)}>{id}</PillButton>
        ))}
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>Safe region: {region ? `${Math.round(region.x)}, ${Math.round(region.y)} · ${Math.round(region.w)} × ${Math.round(region.h)}` : 'not measured'}</p>
    </>
  );
}

export function PanelLayerSection() {
  const [band, setBand] = useState(false);
  const [vol, setVol] = useState(0.7);
  return (
    <PanelLayer page="/gallery" storageKey="maia.gallery.panels.v1" label="Gallery panels">
      <GlassCard style={CARD}>
        <SectionHeading title="PanelLayer" meta="floating panels that never overlap or shift the page" />
        <p style={{ color: 'var(--ink-dim)' }}>
          Open the panels, then drag one onto another: it moves to the nearest free spot. Drop near the left, right or bottom edge to
          dock it, or on another panel's header to make tabs; drag the front tab out to detach it. Arrows on a focused header move it,
          Alt+arrows resize. Under 600 px wide they share one bottom sheet.
        </p>
        <Controls />
        <Toggle checked={band} onChange={setBand} label="Protect a top band" />
      </GlassCard>
      {band && <Band />}
      <FloatPanel id="mixer" title="Mixer" defaultRect={{ x: 24, y: 120, w: 300, h: 220 }}>
        <Slider label="Volume" value={vol} min={0} max={1} step={0.01} onChange={setVol} />
      </FloatPanel>
      <FloatPanel id="notes" title="Notes" defaultRect={{ x: 40, y: 140, w: 280, h: 200 }}>
        <p style={{ margin: 0 }}>Opened on top of Mixer, it gives way to the nearest free spot.</p>
      </FloatPanel>
      <FloatPanel id="meters" title="Meters" defaultRect={{ x: 60, y: 160, w: 240, h: 160 }} docks={['bottom']}>
        <p style={{ margin: 0 }}>Docks only to the bottom.</p>
      </FloatPanel>
    </PanelLayer>
  );
}
