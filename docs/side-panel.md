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
- **Motion** (pop-bloop pick B's droplet): the panel spreads out of the strip as a growing circle, 380 ms, and draws back in 240 ms
  when closed (`usePresence` keeps it mounted for the exit). `originY` says where on the panel it grows from. Under Reduce
  Motion or Performance mode it is a 120 ms crossfade. No sound here: an app that wants one adds its own, off by default.
- **Escape** closes it and stops there (`stopPropagation`), so the page behind does not also react.
- **Inset:** `inset={STRIP_WIDTH}` keeps room for a GlyphStrip at the edge; `--side-reserve` counts it even while the panel is closed.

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

## GlyphStrip

A slim strip (44 px, 52 with its gap) of glyph launchers fixed at the right edge, always there; the SidePanel opens beside
it. New 7 Dec 2026 (ozo pops panel pass, variant C). Buttons show their name and key in a tooltip on the left; an open tool
wears a hue bar and `aria-pressed`. A `GlyphStripGap` sets the foot (Library, Toolbag) apart. Hidden under 700 px.

```tsx
<GlyphStrip label="Pops">
  <GlyphStripButton icon={<Glyph name="keys" />} label="kekek" chord="Alt+k" on={open} hue="#ff8fd6" onClick={toggle} />
  <GlyphStripGap />
  <GlyphStripButton icon={<Glyph name="library" />} label="Library" onClick={() => panel.toggle()} />
</GlyphStrip>
<SidePanel store={panel} label="Pops" inset={STRIP_WIDTH}>...</SidePanel>
```

## Docking windows into the panel (PanelDock)

DockDeck has a ninth side, `'panel'`. Mount `<PanelDock />` inside a SidePanel's body: every DockWindow whose side is
`panel` renders there, stacked (or as tabs, with the same bar as any zone). With no PanelDock mounted (the panel closed)
those windows are not shown and come back with it. The panel side exists only on a deck given `library` (the same prop that
adds the ☰ button): on a deck without it, a window docked to `panel` docks to the right edge instead, and the "Move to" menu does not offer it. `defaultSide="panel"` on a window docks it there the first time. A window can still be moved out to any other
side or floated.
