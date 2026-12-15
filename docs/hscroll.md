# HScroll

**HScroll** is new in maia-ui (15 Dec 2026): a horizontal strip for card rails, swimlanes and wide rows that shows
when there is more. It sits on **ScrollArea**, which keeps its drawn bar and its soft edge fades; HScroll adds a flex
row and two round glass arrows (maia **IconButtons**) that appear only on the sides that hide content.

```tsx
<HScroll label="Recent sets">
  {sets.map((s) => <LinkTile key={s.id} ... />)}
</HScroll>
<HScroll label="Lanes" step={0.5} trackClassName="my-gap" fade={false}>...</HScroll>
```

- `label`: names the scrolling region (default "Scrollable content").
- `step`: the share of the visible width one arrow press scrolls (default 0.85, clamped 0.1..1), so one item of
  context stays in view.
- `fade`: ScrollArea's edge fades (default on).
- `className` on the wrapper, `trackClassName` on the flex row, `style` on the wrapper.
- Give children a fixed width; they never shrink (`flex: none`). Don't nest HScrolls, and don't use it for content
  that should wrap instead.

**How it behaves**
- **Only where it applies.** At the start only the right arrow shows; in the middle both; at the end only the left.
  4 px of slack (`HSCROLL_SLACK`) absorbs sub-pixel widths and snapping.
- **Stays right as things change.** A ResizeObserver on the strip and each child, and a MutationObserver for added
  or removed children, re-measure, so late cards or a resized window update the arrows. State only changes when a
  side flips, so scrolling never causes a render storm.
- **Pure helpers** for hosts and tests: `hscrollEdges(scrollLeft, clientWidth, scrollWidth)`, `hscrollSameEdges`,
  `hscrollAmount(clientWidth, step, dir)` and `hscrollBy(el, step, dir, reduce)`.

**Accessibility**
- The strip is ScrollArea's focusable `role="region"` with the label, so keyboard users focus it and scroll with
  the arrow keys. Its focus shows as a 2 px holo spectrum edge under the row.
- The arrows are labelled "Scroll left" and "Scroll right". While their side hides nothing they are out of the tab
  order and `aria-hidden`. Their focus shows maia's `--focus` ring with the spectrum edge as the border. If an arrow
  holds focus when its side runs out, focus moves to the strip so it never sits on a hidden control.
- **Motion:** arrows fade and scale in with `--ease`; an arrow press glides. Reduced motion (the OS setting or the
  comfort setting) jumps instead, and with Calm or Performance mode the arrows appear without moving.
- Higher contrast strengthens the arrow edge; forced colours use the system colours and a plain outline.
- Touch screens get 36 px arrows.

**Tokens:** `--hscroll-gap` (the row's gap, default `--space-3`), `--hscroll-edge` (the focus edge, a gradient;
default accent, accent-2, viviv-ecto). Arrows take the IconButton look (`--hairline`, `--ink-dim`, glass).
