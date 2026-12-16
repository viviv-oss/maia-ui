# Drag lock

New in maia-ui, 16 Dec 2026. The owner: "while I'm moving the dial, I shouldn't be able to select text and a label."
One shared lock (`src/lib/dragLock.ts`) that every dragged control goes through, so a drag never selects text, in a
browser or in a plugin's webview.

## What it does

It is scoped to the drag, not the page (the owner: "its just on certain controls we need it, especially in plugins").
Text selection stays normal everywhere until a dial, knob, slider, fader, pad or grip is pressed. While that drag is
live:

- a `selectstart` guard refuses a new selection;
- a `selectionchange` guard clears any selection a webview still makes (WebKit in a plugin host);
- the selection already there is cleared once when the drag starts.

`<html>` carries `data-maia-dragging` as a marker for tests and UI; no stylesheet uses it to turn selection off
page-wide. The lock is counted (two fingers on two faders release it only when both lift) and lets go on `pointerup`,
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

## A control's own label and readout

`touch.css` keeps a drag control's own text unselectable: anything inside a `[role="slider"]`, the Dial's
`.dial-field` (its name and value beside it), and the knob, fader and param rows already listed there. Every other
label on the page selects normally. Text inputs, number fields, textareas, `contenteditable` and `.selectable` stay
selectable, so a value can still be copied.

## Guarded

`tests/drag-lock.test.ts` checks the lock is set and released (up, cancel, lost capture, blur, two pointers) and that
the selection is cleared and refused only while a drag is live. Each plugin page in ozo-plugins has its own
`ui/tests/drag-select.test.ts`. `tests/design-rules.test.ts` rule (c) fails the suite if a control calls
`setPointerCapture` itself, follows a pressed pointer without `captureDrag` or `useDrag`, turns selection off
page-wide, puts a wildcard on general labels, or turns selection back on for a drag control's own label. Hover-only pointer followers (Tilt, HoloFoil, menus) are listed exceptions.
