# PanelLayer and FloatPanel

New in maia-ui on 15 Dec 2026, as a first pass. One shared layer for floating panels. Panels never cover each other or the app's own band and bar, never move the page, and turn into one bottom sheet on a phone.

```tsx
<PanelLayer page={path} storageKey="app.panels.v1" protect={[{ selector: '.band', edge: 'top' }, { selector: '.bar', edge: 'bottom' }]}>
  …the app…
  <FloatPanel id="mixer" title="Mixer" defaultRect={{ x: 24, y: 120, w: 320, h: 260 }}>…</FloatPanel>
</PanelLayer>

const panels = usePanels();        // panels.open('mixer'), close, toggle, isOpen
useProtectedRegion(ref, 'bottom'); // keep an element clear, from inside the layer
const region = useSafeRegion();    // the safe region, for an app's own overlays
```

## The safe region

Panels live only inside the safe region. It is built from:

- **The visible viewport:** `visualViewport`, so the on-screen keyboard and Safari's toolbars take their share.
- **Minus the safe-area insets:** read from `env(safe-area-inset-*)` through a hidden probe. The page needs `viewport-fit=cover`.
- **Minus every protected region:** each one guards an edge (`top`, `bottom`, `left`, `right`), and nothing goes past it on that side. If an element is given without an edge, its edge is the side its centre is nearest.
- **Minus an 8 px margin.**

The layer writes the region to `--layer-top`, `--layer-right`, `--layer-bottom` and `--layer-left` on `<html>`, with the keyboard's height in `--layer-kb`. CSS-placed overlays can keep to it too. DockDeck's zones and its peek button already do. Outside a PanelLayer they fall back to 8 px, as before.

## Rules

| Rule | What happens |
| --- | --- |
| Overlays only | Panels are `position: fixed` in a portal. Nothing is reserved in the page and nothing is padded, so moving, resizing or opening a panel never shifts the main content. |
| Gap | 8 px between any two panels, and between a panel and the region's edge. |
| Snap | On drop, each axis snaps on its own within 12 px: to the region's edges, flush beside a neighbour, or in line with a neighbour's edge. A neighbour pulls on x only when it is level with the panel. |
| Newest gives way | Panels are placed oldest first. One that lands on a taken spot moves to the nearest free one. |
| Fold before overlap | When there is no free spot at full size, a panel shows folded (header only). When even that won't fit, it steps aside: it isn't drawn until there is room, and `onCrowded(ids)` tells the host so it can say "1 of your widgets stepped aside". `crowded="overlap"` draws it anyway, marked `data-crowded`, for a host that handles it itself. |
| Dock | Drop with the pointer near the left, right or bottom edge to dock there as a strip the length of that edge. Each edge holds one strip; floating panels keep to what is left. `docks` limits the edges a panel may use. |
| Tabs | Drop a panel's header on another panel's header to put both in one frame as tabs. Drag the front tab out to detach it. |
| Remembered | Saved per page in localStorage. Rectangles are clamped when they are read and on every resize, so a layout saved on a desktop never opens off a phone's screen. |

## Props worth knowing

- **`PanelLayer`:**
  - `container`: where panels are drawn. Default `document.body`. Pass a full-screen element so panels stay visible in fullscreen.
  - `protect`: protected regions found by selector.
  - `crowded` and `onCrowded`: see "Fold before overlap" above.
- **`FloatPanel`:**
  - `sheet={false}`: keeps a small widget floating on a phone instead of joining the sheet.
  - `compact`: a 32 px header for a dial or a single control. It is still 44 px to touch. Its close button keeps a 32 px hit area like every panel's, with the round backing drawn smaller inside it.
  - `onClose`: called after the close button or Escape. Use it for "back to the dock".
  - `docks={[]}`: float only.
- **`usePanels().open(id, { x, y })`:** opens a panel where the pointer let go, at its size. The newest gives way.
- **Protected regions** count only while they show (not `hidden`, `display: none` or `visibility: hidden`), and are measured again when they appear.
- **Stable hooks:** every panel carries the `float-panel` class and `data-float-panel="<id>"`, so a page can skip its own keys while focus is inside one.

## Gestures and keys

- **Move:** drag the header. **Resize:** drag the corner grip. On a docked strip, drag its inner edge instead.
- **Pointer handling:** pointer capture, and a 6 px threshold so a tap stays a tap. `touch-action: none` is set only on the header and the grips, so panel bodies still scroll.
- **Hit areas:** the grip is 44 px to touch and 14 px to see. Headers are 44 px tall.
- **Keys on a focused header:**
  - Arrows move the panel, 16 px a step. Shift makes it 64 px.
  - Alt with the arrows resizes it.
  - Escape closes it.
- **Keys on tabs:** Left and Right move between them.

## Phones

Below 600 px wide (`phoneMax`), every open panel (except those with `sheet={false}`) goes into one BottomSheet with peek, half and full detents. The sheet has one tab per panel, the front panel's body fills it, and its stacking level is 85.

The sheet's drag, flick, handle and keys are BottomSheet's own; see bottom-sheet.md.

## Accessibility and motion

- **Panels:** each panel is a labelled non-modal dialog (`role="dialog"`, `aria-modal="false"`, `aria-labelledby` the title). The header's name says how to move and resize the panel from the keyboard.
- **Tabs:** a `tablist` with roving focus.
- **Motion:** after a drop, a panel settles in 180 ms. Reduce Motion (from the OS or `data-motion="reduce"`) and Performance mode drop the transition.

## Stacking

| z-index | What |
| --- | --- |
| 70 | The layer, and docked strips |
| 71 and up | Floating panels, newest on top |
| 85 | The phone sheet |

Tooltips (80) and menus (90) open above floating panels.

## DockDeck changes in the same pass

- **Zones and peek button:** zones keep to `--layer-*` when a PanelLayer is present. The peek button keeps clear of the home indicator.
- **No reserve change mid-drag:** `--dock-reserve` no longer changes while a panel is being dragged. Before, the page jumped under the pointer when a docked pop was lifted out of its zone.
- **New `reserve={false}` prop:** turns the reserve off for overlay-only decks.
- **Floating DockPanels stay on screen:** a floating DockPanel's saved spot is now clamped live with CSS, so after a rotation or on a smaller screen it stays on screen.

## Placement maths

The maths is pure and tested (`panelPlace.ts`): `safeRegion`, `keyboardInset`, `clampRect`, `snapRect`, `freeSpot`, `arrange`, `panelDockAt`, `dockRect`, `floatRegion`, `keyNudge` and `readRect`.

## Credits

The ideas behind this come from:

- **Snapping, flip and shift:** Floating UI's `flip`, `shift` and `size` middleware.
- **Docking state:** the tree-and-floating-group models of Dockview, FlexLayout and Golden Layout.
- **Sheet gestures:** Vaul's sheet gestures.
- **Keyboard viewport:** the Chrome team's viewport-resize and VirtualKeyboard notes, and MDN on `visualViewport`, `env()` and the Popover API.
- **Resizable separators:** the WAI-ARIA window splitter pattern.
- **Packing:** free-rectangle packing (MaxRects).
- **Own earlier work:** ozo fm's measured free space.

No code was copied.

## One panel surface (15 Dec 2026)

Every floating panel and stack draws the same glass, from five tokens a theme sets once (and its dock can use too, so
they never drift): `--panel-surface` (the glass colour and alpha), `--panel-surface-blur` (the backdrop filter),
`--panel-surface-border`, `--panel-surface-shadow` and `--panel-surface-radius`. Reduce transparency makes it solid and
drops the blur; the lite tiers drop the blur. Accents (a brand's edge) stay on the handles, the divider and the front
tab's foot line, never on the surface.

## Fit

`fit` on a FloatPanel makes it, or the stack it fronts, as tall as its content while it floats, so it doesn't scroll
when there's room (it stops at the room it has). Resizing keeps the size you chose; a double-click on the resize corner
goes back to fitting, and joining a new stack starts it fitting again.

## Drags always end

A resize holds the pointer from the press; a move follows the press on the window until it lets go (so a quick flick
still moves and joins). A drag ends on release, cancel, lost capture or the window losing focus, and a pointer that
moves with no button held ends it rather than resizing.

## Stacks and their tabs

A lone panel shows only its head. Tabs appear once two or more panels share a frame, in maia's Tabs look: a glassy
track inset from the panel's edge, the front tab lifted slightly and marked by the accent along its foot (the handle
colours, so a brand's edge). Stack panels by dropping one's head on another's, or with the + on a head, which lists
the other open panels (`stackInto`); drag the front tab out to tear it off into its own panel.
