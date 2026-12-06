# Performance controls

Controls for playing effects live: on while held, released cleanly.

- **HoldPad**: a button that is on only while held (pointer, Space or Enter while focused, or an optional page-wide
  `hotkey`). `held` shows it held from outside (a MIDI note, a key handled by the app); `learning` marks it as the
  control being MIDI-learned. Pointer capture means sliding off never leaves it stuck; unmounting releases it.
- **PadGrid**: a labelled row or grid of pads (`columns`). Each pad tracks its own pointer, so several fingers can hold
  several pads at once on a touch screen.
- **XYPad `onHold` / `held`**: the two-axis pad as a performance surface. `onHold(true)` fires when a finger, the mouse
  or Space goes down on the field and `onHold(false)` when it lifts, never twice in a row with the same value, and a
  hold never outlives the pad (unmount or blur releases it). `onChange` still reports the position while held. `held`
  lights the field (`data-held`) without touching it. Without `onHold` the pad behaves and renders exactly as before.

```tsx
<XYPad label="Mess" x={x} y={y} display={`${div} · ${Math.round(y * 100)}%`}
  onChange={(nx, ny) => move(nx, ny)} onHold={(on) => (on ? engage() : release())} />
```
