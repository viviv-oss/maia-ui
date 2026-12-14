// Gallery card for TileLayout and PanelGrid (new in maia-ui): panes the person tiles, and panels they arrange.
import { useState } from 'react';
import { GlassCard, PanelGrid, PanelGridItem, PillButton, SectionHeading, TileLayout, type Tile } from '../src/index';

const START: Tile = { kind: 'split', dir: 'row', ratio: 0.5, a: { kind: 'pane', id: 'mixer' }, b: { kind: 'pane', id: 'effects' } };
const note = (text: string) => <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: 0, padding: 12 }}>{text}</p>;

export function TileLayoutSection() {
  const [arrange, setArrange] = useState(false);
  return (
    <GlassCard variant="panel" style={{ width: '100%', maxWidth: 880 }}>
      <SectionHeading title="Tile layout" meta="TileLayout" />
      <div style={{ height: 280, display: 'grid' }}>
        <TileLayout label="Gallery panes" initial={START} pickMode="free" panes={{
          mixer: { title: 'Mixer', render: () => note('Drag this header onto the other pane to dock it on a side.') },
          effects: { title: 'Effects', render: () => note('Split, expand or close it from the header.') },
          notes: { title: 'Notes', render: () => note('A third pane, picked from a header.') },
        }} />
      </div>
      <div style={{ marginTop: 20 }}><SectionHeading title="Panel grid" meta="PanelGrid, PanelGridItem" /></div>
      <PillButton onClick={() => setArrange(!arrange)} pressed={arrange}>Arrange</PillButton>
      <PanelGrid label="Gallery panels" storageKey="gallery.panels.v1" arrange={arrange} defaults={{ one: { cols: 6 }, two: { cols: 6 } }}>
        <PanelGridItem id="one" label="One">{note('Drag the handle to move it.')}</PanelGridItem>
        <PanelGridItem id="two" label="Two">{note('Drag an edge to resize it.')}</PanelGridItem>
      </PanelGrid>
    </GlassCard>
  );
}
