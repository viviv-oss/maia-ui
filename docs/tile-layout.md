# TileLayout and PanelGrid

New in maia-ui, 8 Dec 2026 (made for ozo's Streams cockpit). Two ways to let the person arrange a busy page.

## TileLayout

Panes tiled in a tree of splits, like an editor's.

```tsx
const START: Tile = { kind: 'split', dir: 'row', ratio: 0.5, a: { kind: 'pane', id: 'mixer' }, b: { kind: 'pane', id: 'effects' } };
<TileLayout label="Console" storageKey="app.tiles.v1" initial={START} pickMode="free"
  panes={{ mixer: { title: 'Mixer', render: () => <Mixer /> }, effects: { title: 'Effects', render: () => <Effects /> } }} />
```

- Each pane's header picks what it shows, splits right or down, expands and closes. Drag a header onto another pane:
  near an edge docks it there, the middle swaps the two.
- The tree is saved per `storageKey` and read defensively: unknown pane ids are dropped.
- A tile can hold several panes as tabs. `pickMode="free"` never takes a pane from another tile.
- Narrower than `stackBelow` px (640 by default), the panes stack in a column.

## PanelGrid

Panels on a column grid, moved and resized while `arrange` is on.

```tsx
<PanelGrid label="Dashboard" storageKey="app.panels.v1" arrange={arranging} defaults={{ sound: { cols: 6 } }}>
  <PanelGridItem id="sound" label="Sound"><Sound /></PanelGridItem>
</PanelGrid>
```

- Drag the handle to move a panel, its edges or corner to resize it. On the handle, arrows move it, Shift with arrows
  resizes it and Option with Left or Right changes its column.
- Wrappers between the grid and its items need `display: contents`.
- Under 720 px wide every panel takes the full width.
