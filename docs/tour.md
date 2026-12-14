# Tour

New in maia-ui, 14 Dec 2026. A short, optional guided tour over a page's real controls: a ring round one control and a
small card beside it. The control inside the ring keeps working.

```tsx
<Tour label="Player tour" open={open} onClose={(finished) => setOpen(false)} steps={[
  { target: '.play', title: 'Start the music', body: 'Press Play.', done: playing },
  { target: '.volume', title: 'Volume', body: 'Drag it, or use the arrow keys.' },
]} />
```

- `target`: a CSS selector. The card goes under, above or beside it and never leaves the window. With no target, or
  one that isn't on the page, the card sits in the middle.
- `done`: a step that waits. While false there is no Next (Skip still works); once true the tour moves on by itself.
  Steps without it have Next. Coming Back to a finished one shows Next.
- `enter`: runs as the step starts, to open the panel it points into.
- Start it only when the person asks, and leave a way to start it again (a button in settings). Keep it under eight steps.
- Escape ends it. Focus moves to the card at each step and back to where it was at the end. It does not trap focus.
- Reduce motion removes the slide between controls.
