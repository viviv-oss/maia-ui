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

## Loose widgets: DragOutGrip and WidgetHome

A control dragged out of its panel becomes a compact `FloatPanel` in a `PanelLayer` (see panel-layer.md), which keeps it
on screen and off everything else, and remembers where it is.

```tsx
const panels = usePanels();
{panels.isOpen('zoom')
  ? <WidgetHome label="Zoom" onReturn={() => panels.close('zoom')} />
  : <><DragOutGrip label="Zoom" within={() => panel.getBoundingClientRect()} onOut={(at) => panels.open('zoom', at)} /><Param … /></>}
<FloatPanel id="zoom" title="Zoom" defaultRect={{ x: 24, y: 120, w: 196, h: 104 }} docks={[]} sheet={false} compact><Param … /></FloatPanel>
```

- Drag the grip outside `within` and let go: `onOut(at)` with where it was dropped. Return or Space on the grip does the
  same from the keyboard, just above the panel.
- `docks={[]}` keeps the widget floating, `sheet={false}` keeps it loose on a phone, and `compact` gives it a slim header.
  The panel's close button or Escape on its header sends it home.
- `WidgetHome` sits where the control was: "Zoom is on the screen", with Bring back.
