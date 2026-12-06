# TileGrid

New in maia-ui, 6 Dec 2026 (made for ozo's plugin catalog). A grid of tiles to pick one from: a storefront of cards, a
set of presets shown large.

```tsx
<TileGrid label="Plugins" items={items} itemKey={(m) => m.id} itemLabel={(m) => `${m.name}, ${m.kind}`}
  value={picked} onPick={setPicked} minWidth={240} empty="No plugins match."
  render={(m, selected) => <MyCard item={m} selected={selected} />} />
```

- The app draws each tile's content (`render`), so it gives the tiles its own look; the grid gives the layout
  (`auto-fill` columns no narrower than `minWidth`), the hover, the picked edge (`--accent`) and the focus ring (`--focus`).
- One tab stop: a `role="listbox"` with a `role="option"` per tile, `aria-selected` on the picked one and the tile's
  `itemLabel` as its name. Arrows move across and down as the grid wraps (`tileKey` is the pure key map), Home and End
  jump, Return or Space picks, a click picks.
- A tile is one control: put no buttons inside it. Actions for the picked item go beside the grid (a detail panel).
- No motion beyond a short colour change, off under Reduce Motion.
