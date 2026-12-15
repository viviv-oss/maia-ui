<!-- Popover is new in maia-ui (15 Dec 2026). -->
# Popover

**Popover** is new in maia-ui (15 Dec 2026): a small glass layer tied to a control, such as a filter panel, a details
card or a picker's list. It opens below its anchor, flips above when there is no room below, stays inside the viewport,
and scrolls when it fits neither side whole. A thin spectrum edge marks the side that faces the anchor. For a menu of
actions use `Menu` or `Dropdown`; for a modal question use `Dialog`.

```tsx
const ref = useRef<HTMLButtonElement>(null);
const [open, setOpen] = useState(false);

<PillButton ref={ref} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>Filters</PillButton>
<Popover open={open} anchor={ref} onClose={() => setOpen(false)} matchWidth={false} label="Filters">…</Popover>
```

| Prop | Default | |
| --- | --- | --- |
| `open`, `anchor`, `onClose(reason)` | | The caller owns `open`. `reason` is `'outside'` or `'escape'`. |
| `at` | | Place it beside this box (viewport pixels) instead of the anchor: a canvas handle, a word, a click (`popoverPoint(x, y)`). A function is read each time it is placed, so it follows something that moves. The anchor still owns outside presses, Escape's focus return and where it is drawn. |
| `matchWidth` | `true` (`false` with `at`) | Take the anchor's width, or use it as a minimum and grow to the content. |
| `maxHeight` | `320` | Tallest it grows before its content scrolls. |
| `prefer` | `'below'` | Open below or above; it flips when that side has no room. |
| `align` | `'start'` | Line up with the anchor's left edge, or (`'end'`) its right edge. |
| `onOpen` | | Called each time it opens (a sound, a count). |
| `role`, `label`, `id` | `'dialog'` | Its role and accessible name; a picker's list passes `role="listbox"`. |
| `className`, `style` | | |

**How it behaves**
1. **It always fits.** The preferred side when the content fits there, else the other side, else the roomier side at
   that height (never under 80 px), and its content scrolls. Its left edge follows the anchor (or its right edge with
   `align="end"`) and is clamped 8 px inside the viewport; it is never wider than the viewport, even when its content is. It is placed again
   on every render, on resize, on any scroll and when its own size changes. The maths is `placePopover`, pure and
   tested, on top of `placePanelFit` (PanelPortal).
2. **It floats above clipping.** It is drawn into `document.body`, or for an anchor inside a shadow root, the twin
   shadow root `portalTarget` keeps with the same styles, so no scroll area, rail or transformed parent cuts it off.
   It stays hidden until it has been measured, so it never flashes in the wrong place.
3. **The anchor toggles it.** A press on the anchor is not outside, so the anchor's own click can open and close it.
   Presses inside shadow roots count too (`inside`).
4. **Escape goes to it first.** Escape is caught on the window before anything else and stopped there, so a dialog or
   drawer underneath stays open. With focus inside the popover, a menu, combobox or tooltip inside it uses Escape
   first (it calls `preventDefault`), and the next Escape closes the popover. With popovers opened from popovers, only
   the newest closes. Focus then goes back to the anchor.
5. **An input anchor keeps its focus.** A press on the layer does not move focus, so scrolling a picker's list never
   blurs the field it belongs to. Fields inside the popover still take focus when pressed.

**Accessibility**
- Default `role="dialog"` with the `label` you give it; give the anchor `aria-expanded` and `aria-haspopup`.
- `tabIndex={-1}`, so a caller can move focus into it; keyboard focus on the layer shows a spectrum ring.
- **Motion:** a 4 px rise and fade, from the anchor's side. Reduced motion, Calm and Performance mode (and the OS
  setting) show it in place.
- Reduce transparency gives an opaque layer; higher contrast a stronger rim; forced colours the system ones.

**Pieces:** `placePopover`, `popoverPoint`, `samePopoverPlace`, `watchPopover` (the outside-press and Escape listeners, without React),
`popoverKey` (the layer's own Escape),
`popoverHoldsFocus`, `POPOVER_GAP` (6), `POPOVER_EDGE` (8), `POPOVER_MIN_ROOM` (80).

**Tokens:** `--glass-strong`, `--blur-sheet`, `--hairline`, `--radius-menu`, `--shadow-sheet`, `--ease`, `--focus`.
`--popover-edge` (the spectrum edge, a gradient; default accent to accent-2) and `--popover-edge-width` (1px, 1.5px on
2x screens) fold it into a brand. Dark only.
