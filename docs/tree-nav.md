# TreeNav

**TreeNav** is new in maia-ui (15 Dec 2026): a sidebar tree of folders and items, like a component library's left
rail. The Playground's library uses it (Compose, then a folder per kind of component). Which folders are open is the
host's, so it can remember them.

```tsx
const [open, setOpen] = useState<string[]>(['f:controls']);
<TreeNav label="Components" open={open} onOpenChange={setOpen} selected={picked} onSelect={(id) => go(id)}
  nodes={[
    { id: 'compose', label: 'Compose' },
    { id: 'f:controls', label: 'Controls', meta: 2, children: [{ id: 'c:dial', label: 'Dial' }, { id: 'c:slider', label: 'Slider' }] },
  ]} empty="Nothing matches" />
```

- `nodes`: `{ id, label, children?, meta? }`. A node with `children` (even an empty list) is a folder. `meta` is a short
  trailing note, a count say; a string or number is read with the label ("Controls, 2").
- `open` and `onOpenChange`: the open folders' ids (controlled).
- `selected` and `onSelect(id, node)`: the picked row.
- `empty`: shown in place of the tree when there are no nodes (after a search, say).
- `className` on the tree.
- **Pure helpers** for hosts and tests: `treeRows(nodes, open)` (the visible rows with level, parent, size and place),
  `treeKey(rows, current, key)` (what a key does) and `treeFind(rows, from, text)` (typeahead).

**How it behaves**
- **Pressing a row** picks it. A folder's row also opens it; pressing the folder that is already picked closes it. The
  chevron alone opens or closes without picking.
- **Search** is the host's: filter `nodes` and pass the folders with matches as `open` (the Playground does).

**Accessibility**
- An ARIA `tree` with `treeitem`s in nested `group`s, `aria-level`, `aria-setsize`, `aria-posinset`,
  `aria-expanded` on folders and `aria-selected` on the picked row.
- **One Tab stop** (roving tabindex): the focused row, else the picked one, else the first.
- **Keys:** Up and Down move; Right opens a closed folder, then steps into it; Left closes an open folder, then steps
  out to its folder; Home and End jump; Enter or Space picks; typing letters jumps to the next row that starts with
  them (letters typed within 0.6 s add up).
- Focus shows maia's shared ring (`--focus-ring-inset`) inside the row. The picked row has a soft 8% fill and weight 600, never a side stripe.
- Touch screens get 40 px rows. Reduced motion (the OS setting or the comfort setting) turns off the chevron's turn
  and the hover fades. Forced colours outline the picked row in Highlight.
- **Knobs:** `--tree-indent` (the step per level, 14 px), `--tree-row` (28 px), `--tree-pick` (the picked tint).
