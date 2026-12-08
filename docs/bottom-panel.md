# BottomPanel

A panel across the foot of the page, in columns, that the person can dock, undock, collapse and resize. New in maia-ui
(7 Dec 2026), from the owner's pick in the ozo pops panel design pass (option C). Same quiet header row as SidePanel.

```tsx
import { BottomPanel, BottomColumn, bottomPanel } from 'maia-ui';
const panel = bottomPanel('app.bottom.v1');      // one store per key; remembers open, mode, height and where it floats
<BottomPanel store={panel} label="Pops" title="Pops" left="224px" strip={<GlyphButtons />}>
  <BottomColumn title="Pops" width={300}>...</BottomColumn>
  <BottomColumn title="Open" grow>...</BottomColumn>
</BottomPanel>
panel.toggle()
```

- **Modes:** docked (spans the page's foot from `left`), floating (drag the header; it keeps its height), strip (a 44 px
  bar with the `strip` slot and an open button). The header's buttons switch them; Esc closes.
- **Height:** drag the grip on the top edge, or focus it and press Up and Down (Shift: 80 px), Home, End. 160 to 640 px,
  never more than 70% of the view.
- **Room for it:** at 1400 px and up with a fine pointer, a docked panel (or the strip) writes its height to
  `--bottom-reserve` on `<html>`; pad the page's scroll container with it. Under 1400 px or on touch it floats over the
  page and writes 0. A phone gets a BottomSheet.
- **Columns:** `BottomColumn` (title, width, `grow`), or mount a DockDeck's `PanelDock` inside the body: windows docked to
  the deck's `panel` side then sit side by side as columns.
- Motion: a short rise; a 120 ms fade under Reduce Motion or Performance mode.
