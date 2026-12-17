# ChainStrip

Added 17 Dec 2026 for ozo's **Voxov**, the vocal strip. New in maia-ui. The **ozo ports** folder in the gallery.

A fixed set of modules side by side in signal order, left to right: each a column with an On switch, its name, an
optional gain-reduction readout (a small bar and "-3.2") and its controls stacked below. Drag a column by its head to
put it elsewhere in the chain: it lifts, follows the pointer, and the others slide aside to make room; let go and
`onReorder` gets the new order of keys. Alt+Left and Alt+Right move the focused head by a place (keyboard and screen
readers). The order is the parent's state: ChainStrip only reports the new one.

For a chain whose effects come and go (a rack), use ChainSlot rows instead.

```tsx
<ChainStrip label="Vocal Chain" onReorder={setOrder} items={order.map((k) => ({
  key: k, name: NAMES[k], on: on[k], onToggle: (v) => setOn(k, v), reduction: gr[k], children: <Knobs module={k} />,
}))} />
```

Helpers: `chainMove(list, from, to)`, `chainDropIndex(lefts, widths, from, dx)` (where a dragged column lands),
`chainShift(i, from, to, step)` (how far the others slide) and `chainGrText(db)`.

## Props

`items` (`key`, `name`, `on`, `onToggle`, `reduction`, `extra` in the head, `children`), `onReorder`, `label`,
`className`, `style`.
