# PickerButton

Added 17 Dec 2026 for ozo fm's station picker. New in maia-ui. The **overlays** folder in the gallery.

A Select-shaped trigger, the value and a drawn chevron, that opens a panel of its own instead of a list: a grid of
stations with a search, a set of looks, anything. Use `Select` for a short list of words and `Dropdown` for a menu of
actions; use PickerButton when the choice needs room. The value ends in an ellipsis when long, the chevron turns while
it is open, and the button is 44px tall to tap. Escape or a press outside closes it and puts focus back on the button.

```tsx
<PickerButton value={station.title} label={`Station: ${station.title}. Open the station grid.`} panelLabel="Pick a station"
  width={720} prefer="above" panelClassName="my-grid-panel">
  {(close) => <StationGrid onPick={(s) => { tune(s); close(); }} />}
</PickerButton>
```

Leave `open` out and it keeps its own state; pass `open` and `onOpenChange` to drive it (to clear a search on close).
