# WindowGrip

Made 15 Dec 2026 for beleb's plugin editor: the corner you drag to resize a whole window that draws its own frame. DAWs
such as Logic and Live let a plugin's editor resize but often show no grip, so plugins draw their own. For one edge of
a panel (one size), use ResizeGrip.

```tsx
<div style={{ position: 'relative' }}>
  …
  <WindowGrip width={w} height={h} min={{ width: 640, height: 400 }} defaultSize={{ width: 1040, height: 640 }}
    onResize={({ width, height }) => askHost(width, height)} />
</div>
```

- It resizes nothing itself: `onResize` gets the size asked for (at most once a frame while dragging), and the app
  passes it on. `onResizeEnd` fires when a drag ends or a key resizes, for saving the size.
- It sits in the bottom-right corner of its nearest positioned parent.
- **Drag** measures in screen coordinates, so the grip keeps up while the window's corner moves under it.
- **Keys:** it's a button. The arrows resize by `step` (20 px; Shift five times as far), inside `min` and `max`;
  Enter (or a double-click) goes back to `defaultSize`. A screen reader hears "Resize window" and the size now.
- **Look:** three short strokes in `--ink-faint`, `--ink-dim` on hover, the focus ring on keyboard focus.
- Pure helpers, tested: `windowGripSize(start, dx, dy, min, max)` and `windowGripKey(key, shift, step)`.
