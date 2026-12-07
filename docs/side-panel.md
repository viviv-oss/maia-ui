# SidePanel

A panel at the right edge of the view that stays beside the page: a library, launchers, an inspector. New in maia-ui
(7 Dec 2026), in pop chrome pick A's style: the header's controls rest dim and light up when the pointer or focus
reaches it (always lit on touch); one 14 px inner edge; dark ground like the pops.

```tsx
import { SidePanel, sidePanel } from 'maia-ui';
const panel = sidePanel('app.side.v1');           // one store per key; remembers open and width (localStorage)
<SidePanel store={panel} label="Pops" title="Pops" tools={<IconButton ... />}>...</SidePanel>
panel.toggle();                                    // from a button, a shortcut, a palette command
```

- **Resize:** drag the grip on the left edge, or focus it (a `separator` with its width as value) and press the
  arrows (8 px, Shift 80 px; Left widens), Home (narrowest) or End (widest). Limits `SIDE_MIN` 260, `SIDE_MAX` 560,
  never more than 90% of the view (`clampSideWidth`).
- **Close:** × in the header, or Escape with focus inside.
- **Room for it:** while open on a wide screen it writes its width to `--side-reserve` on `<html>` (0 when closed or on a
  phone). Pad the page's scroll container with it, e.g. `padding-right: calc(32px + var(--side-reserve, 0px))`, the
  way DockDeck's `--dock-reserve` keeps room at the bottom.
- **Phone:** under 700 px (`phoneQuery`) it is a maia-ui `BottomSheet` at half height; drag it down to close.
- **Motion:** a 180 ms slide in; none under Reduce Motion or Performance mode.

Pure helpers, tested in `tests/side-panel.test.tsx`: `clampSideWidth`, `readSide`, `sideKeyWidth`, `sidePanel`.
Gallery: the SidePanel card.

## LauncherRow and LauncherList

One tool per row for a side panel's list: a 16 px glyph in a small square, the name, one line, its key as keycaps
(`Kbd`), pressed (`aria-pressed`, the selected-row look) while the tool is open. A quiet pin sits beside it when
`onPin` is given (filled while pinned); the app keeps the pinned ones first.

```tsx
<LauncherList label="Pops">
  <LauncherRow icon={<Glyph name="loop" />} title="lopol" line="Loop station" chord="Alt+l" on={open} onToggle={toggle} pinned={p} onPin={pin} />
</LauncherList>
```
