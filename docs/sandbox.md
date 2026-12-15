# Sandbox

New in maia-ui, 14 Dec 2026 (made for holo-arsenal's gallery dock). The pieces that make a page of settings feel like a
sandbox: try things, take them back, keep two versions, and pull the controls you care about out onto the screen.

## History

```ts
const history = new History<Look>(100, 600); // keep 100 steps; changes within 600 ms are one step
history.record(current);   // just before each change
const back = history.undo(current); // null when there is nothing to undo
```

A drag is many changes close together, so it undoes in one go. `cut()` makes the next change a step of its own (Remix
calls it, so each Remix is one step).

## flipSnapshot

```ts
const { slots, show } = flipSnapshot(slots, current, 'A', 'B');
```

A and B are two versions to flip between. The first flip copies what is showing into both; after that each side keeps
its own changes.

## RemixBar and LockToggle

```tsx
<RemixBar onRemix={remix} onUndo={undo} onRedo={redo} canUndo canRedo={false} slot={slot} onSlot={flip}
  onCopyLink={copy} onReset={reset} captions />
<LockToggle label="Zoom" locked={locked} onChange={setLocked} />
```

A toolbar (`role="toolbar"`) of Remix, Undo, Redo, the A/B `Segmented`, Copy link (left out when there is no
`onCopyLink`) and Reset. `captions` puts a word under each icon; `vertical` stacks it. The remix itself is the app's:
`LockToggle` is how a setting says Remix should leave it alone.

## Loose widgets: DragOutGrip, FloatWidget, WidgetHome

```tsx
{out ? <WidgetHome label="Zoom" onReturn={back} />
     : <><DragOutGrip label="Zoom" within={() => panel.getBoundingClientRect()} onOut={(at) => setOut(at)} /><Param … /></>}
{out && <FloatWidget label="Zoom" at={out} onMove={setOut} onReturn={back} avoid={() => [panelRect, …otherWidgets]}><Param … /></FloatWidget>}
```

- Drag the grip outside `within` and let go: `onOut(at)` with where it was dropped. Return or Space on the grip does the
  same from the keyboard, just above the panel.
- `FloatWidget` is fixed to the window. Drag its header (or arrow keys on it, Shift for bigger steps) to move it; the
  close button or Delete on the header sends it home. It lands with `placeWidget`, so it stays on screen and off every
  rect `avoid()` gives (the panel, a player bar, the other widgets), and settles again when the window changes size.
- `WidgetHome` sits where the control was: "Zoom is on the screen", with Bring back.
- Keep where the widgets are in the app (localStorage, keyed by the setting) so they come back on reload.

## placeWidget

```ts
placeWidget(want, { w, h }, { w: innerWidth, h: innerHeight }, avoid, 8)
```

Pure: the spot asked for if it is free, else the nearest free spot on a 12 px grid, else the nearest spot inside the
window. Useful for any floating thing that must not cover the rest (a phone at 375 px has little room to spare).
