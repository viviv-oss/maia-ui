# Drag lock

New in maia-ui, 16 Dec 2026. The owner: "while I'm moving the dial, I shouldn't be able to select text and a label."
One shared lock (`src/lib/dragLock.ts`) that every dragged control goes through, so a drag never selects text, in a
browser or in a plugin's webview.

## What it does

While any drag is live, `<html>` carries `data-maia-dragging`. Then:

- `touch.css` turns `user-select` off on every element (`!important`, so no component rule can win);
- a `selectstart` guard refuses a new selection;
- the selection that was already there is cleared when the drag starts.

The lock is counted (two fingers on two faders release it only when both lift) and lets go on `pointerup`,
`pointercancel`, `lostpointercapture` or a window `blur`, so a drag that ends anywhere never leaves the page stuck.

## Using it in a control

```tsx
import { captureDrag } from 'maia-ui';

const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
  if (e.button !== 0) return;
  captureDrag(e);                                   // pointer capture + the lock
  // captureDrag(e, { target: canvas.current });    // capture on another element
  // captureDrag(e, { capture: false });            // drags that hit-test what is under the pointer
  // captureDrag(e, { onRelease: () => ... });      // runs once, however the drag ends
};
```

Value controls built on `useDrag` (Dial, Knob, Fader) already use it. `lockSelection()` is the bare lock, for a drag
that is not a pointer; `isDragLocked()` and `DRAG_ATTR` are there for tests and UI.

## Chrome never selects; values do

`touch.css` also makes control chrome unselectable at all times: `label`, `legend`, everything inside a
`[role="slider"]`, and any class ending in `-label`, `-readout`, `-value`, `-unit`, `-tick` or `-legend`. Text inputs,
number fields, textareas, `contenteditable` and `.selectable` stay selectable (that rule comes last), so a value can
still be copied: double-click an InlineNumber to type, or put the value in a field.

## Guarded

`tests/drag-lock.test.ts` checks the lock is set and released (up, cancel, lost capture, blur, two pointers) and that
the selection is cleared and refused. `tests/design-rules.test.ts` rule (c) fails the suite if a control calls
`setPointerCapture` itself, follows a pressed pointer without `captureDrag` or `useDrag`, or a stylesheet turns
selection back on for chrome. Hover-only pointer followers (Tilt, HoloFoil, menus) are listed exceptions.
