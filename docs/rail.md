# Rail controls

New in maia-ui, 7 Dec 2026 (`src/components/Rail.tsx`, `src/styles/rail.css`). Four pieces that make a side rail
controllable. The app owns every value and saves it where it likes; none of them stores anything.

## ResizeHandle

```tsx
<ResizeHandle label="Sidebar" width={w} onWidth={setW} defaultWidth={216}
  bounds={{ min: 180, max: 360, collapsed: 60 }} onDragging={setDragging} />
```

- A focusable vertical `role="separator"` for a panel's edge (`edge="right"` for a left rail, the default; `"left"` for
  a right-hand panel). `aria-valuenow` is the width in pixels; `aria-valuetext` says when it is collapsed.
- Drag it. Under the snap line (`bounds.snap`, halfway between `collapsed` and `min` by default) it settles at
  `collapsed`, the icons-only width; leave `collapsed` out for no collapse.
- Keys: arrows 8 px (Shift 32 px); stepping under `min` collapses, stepping out of collapsed goes to `min`; Home is the
  narrowest, End the widest; Enter or a double-click goes back to `defaultWidth`. `resizeWidth` and `resizeKey` are the
  pure maths.
- `onDragging` tells the app when a drag starts and ends, so it can switch off width transitions while dragging.

## FoldGroup

```tsx
<FoldGroup title="Find" open={open} onOpen={setOpen} meta={3}>…rows…</FoldGroup>
```

- A heading button with a chevron (down when open, right when folded), `aria-expanded` and `aria-controls`. The body is
  a named `role="group"`, `hidden` while folded.
- Controlled, so the app can save the state and open a group itself (the group holding the current page, say).
- `bare` drops the heading and always shows the body: for an icons-only rail, where there is no room for headings.

## PinButton

```tsx
<div className="pin-host">…<PinButton label="Library" pinned={on} onPin={setOn} tabIndex={-1} /></div>
```

- A small toggle named "Pin Library" or "Unpin Library", `aria-pressed`. It rests hidden until its row (the nearest
  ancestor with the class `pin-host`) is hovered or holds focus; a pinned one stays visible, and on touch screens every
  one shows at a 32 px target. `reveal={false}` keeps it always visible.
- Put it beside a link, never inside one. Pass `tabIndex={-1}` when the row offers pinning another way (a context menu,
  a command), so a long list does not double its Tab stops.

## ReorderList

```tsx
<ReorderList label="Pinned" ids={pins} onReorder={setPins} nameOf={(id) => title[id]} render={(id) => <Row id={id} />} />
```

- Rows drag to a new place (native drag and drop); a hairline in `--info` shows where the row will land.
- From the keyboard: focus anything in a row and press Alt+ArrowUp or Alt+ArrowDown (Alt+Home, Alt+End). Focus stays on
  the moved row, and a polite live region says where it went ("Library moved to 1 of 3").
- `moveItem` and `reorderKey` are the pure maths.

Motion is limited to short colour, opacity and chevron turns, all off under Reduce Motion.
