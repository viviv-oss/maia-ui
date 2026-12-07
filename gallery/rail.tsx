// Gallery card for the rail controls (new in maia-ui): ResizeHandle, FoldGroup, PinButton and ReorderList together, as
// a small side rail with a pinned group, two folding groups and a draggable edge.
import { useState, type CSSProperties } from 'react';
import { FoldGroup, GlassCard, PinButton, ReorderList, ResizeHandle, SectionHeading, type WidthBounds } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const BOUNDS: WidthBounds = { min: 160, max: 320, collapsed: 52 };
const PAGES: Record<string, { title: string; group: string; mark: string }> = {
  inbox: { title: 'Inbox', group: 'Start', mark: 'I' },
  today: { title: 'Today', group: 'Start', mark: 'T' },
  search: { title: 'Search', group: 'Find', mark: 'S' },
  archive: { title: 'Archive', group: 'Find', mark: 'A' },
  tags: { title: 'Tags', group: 'Find', mark: '#' },
};
const ROW: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, color: 'var(--ink-dim)', fontSize: 13 };

export function RailSection() {
  const [width, setWidth] = useState(200);
  const [open, setOpen] = useState<Record<string, boolean>>({ Pinned: true, Start: true, Find: true });
  const [pins, setPins] = useState<string[]>(['search']);
  const icons = width <= (BOUNDS.collapsed ?? 0);
  const pin = (id: string, on: boolean) => setPins((p) => (on ? [...p.filter((x) => x !== id), id] : p.filter((x) => x !== id)));
  const row = (id: string) => (
    <div className="pin-host" style={ROW}>
      <span aria-hidden="true" style={{ width: 16, textAlign: 'center', color: 'var(--ink)' }}>{PAGES[id].mark}</span>
      {icons ? <span className="visually-hidden">{PAGES[id].title}</span> : <span style={{ flex: 1 }}>{PAGES[id].title}</span>}
      {!icons && <PinButton label={PAGES[id].title} pinned={pins.includes(id)} onPin={(on) => pin(id, on)} />}
    </div>
  );
  const group = (g: string, ids: string[], body = <>{ids.map((id) => <div key={id}>{row(id)}</div>)}</>) => (
    <FoldGroup key={g} title={g} open={open[g] ?? true} onOpen={(o) => setOpen({ ...open, [g]: o })} bare={icons} meta={!icons && g === 'Pinned' ? ids.length : undefined}>{body}</FoldGroup>
  );
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Rail controls" meta="ResizeHandle, FoldGroup, PinButton, ReorderList" />
      <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '0 0 12px' }}>
        Drag the edge (or focus it and use the arrows; under {BOUNDS.min} px it snaps to icons; double-click or Enter resets). Fold a group with its chevron.
        Hover a row to pin it; drag pinned rows, or Alt with the up and down arrows.
      </p>
      <div style={{ display: 'flex', height: 300, border: '1px solid var(--hairline)', borderRadius: 12, overflow: 'hidden' }}>
        <nav aria-label="Gallery rail" style={{ width, flex: 'none', overflow: 'auto', padding: '8px 4px', background: 'var(--glass-strong)' }}>
          {pins.length > 0 && group('Pinned', pins, <ReorderList label="Pinned" ids={pins} onReorder={setPins} nameOf={(id) => PAGES[id].title} render={row} />)}
          {['Start', 'Find'].map((g) => group(g, Object.keys(PAGES).filter((id) => PAGES[id].group === g)))}
        </nav>
        <ResizeHandle label="Gallery rail" width={width} onWidth={setWidth} bounds={BOUNDS} defaultWidth={200} />
        <div style={{ flex: 1, padding: 12, fontSize: 12, color: 'var(--ink-faint)' }}>Width {width} px{icons ? ' (icons)' : ''}</div>
      </div>
    </GlassCard>
  );
}
