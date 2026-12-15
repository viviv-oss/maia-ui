# Island

**Island** is a Dynamic Island-style header: a small black pill floating at the top centre of a page, in place of a
header bar. At rest it holds a glyph, a coloured dot and a live line (the section in view, say). Pressed, or hovered
with a mouse, it grows into a panel that holds whatever the page gives it: links, view toggles, settings. First used
by the svo portfolio (15 Dec 2026); holo, ozo and viviv want it too (universal-components Parcel).

```tsx
<Island glyph={<Monogram />} label="Menu: links and view" status={sectionTitle} dot={branchColour}>
  <ContactRow /> <Segmented … /> <ComfortMenu />
</Island>
```

- `glyph`, `dot`, `status`: what the resting pill shows. `status` is also announced politely.
- `children`: the open panel. `open` and `onOpenChange` to control it; otherwise it keeps its own state.
- `hoverOpen` (default true): a mouse opens it on hover and it closes on leave; presses and keys pin it open.
- `still`: no grow animation. It is still anyway under Reduce Motion, Calm and the OS setting.
- Style: `styles/island.css`; `--island-accent` tints the ring on hover and focus.
- Pure helper: `islandTab(index, count, back)` (where Tab goes inside the panel).

**Accessibility**
- The pill is a button with `aria-expanded` and `aria-controls`; its label names what it opens.
- Pressed open, focus moves to the first control in the panel and Tab stays inside; Escape closes and returns focus
  to the pill; a press outside closes it.
- Opened by hover, focus stays where it was, and it closes when the pointer leaves.
- No motion beyond the grow, which is off under Reduce Motion.

## Resting extras (15 Dec 2026)

- `aside`: a tiny control beside the resting pill, always visible (a two-way view switch, say).
- `shimmer`: one sheen across the pill on first show, to hint it can be pressed; skipped when `still`, under reduced motion or Calmer.
- The open panel fits its content. On short screens it scrolls with a thin bar in the island accent; nothing inside it shows a native scrollbar.
