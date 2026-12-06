# SplitPane

New in maia-ui, 6 Dec 2026. Two panes side by side (`orientation="row"`) or stacked (`"column"`), with a divider.

```tsx
<SplitPane label="Split view" orientation={o} ratio={ratio} onRatio={setRatio}
  first={<Grid />} second={<Timeline />} firstLabel="Session" secondLabel="Arrangement" min={0.15} />
```

- The app owns `ratio` (the first pane's share, 0..1) and saves it where it likes; `clampRatio` keeps it inside
  `[min, 1 - min]`.
- The divider is a focusable `role="separator"` with `aria-valuenow` in percent. Drag it, or use the arrows along the
  split (5 %, Shift 20 %), Home and End; Enter or a double-click centres it (`splitKey` is the pure key map).
- Each pane is a named region (`<section aria-label>`, `tabIndex={-1}`, `data-pane="first" | "second"`), so a page can
  move focus between them (`root.querySelector('[data-pane="second"]').focus()`). A focused pane gets an inset ring.
- To swap panes, swap what you pass as `first` and `second` (and their labels).
- No motion beyond a short colour change on the divider, off under Reduce Motion.
