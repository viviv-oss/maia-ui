# Skeleton

**Skeleton** is new in maia-ui (15 Dec 2026). A loading placeholder: a few hairline lines, each narrower than the last,
with a faint holo spectrum shimmer drifting across and a calm rippling pulse, so a slow source never leaves a hole in a
panel.

```tsx
{loading ? <Skeleton rows={4} /> : <FileList files={files} />}
<Skeleton label="Loading recent files" />
```

- `rows`: number of lines (default 3, rounded and clamped to 1..50).
- `label`: makes it an announced status (see below).
- `className`, `style`.
- `skeletonWidths(rows, min = 30)`: the widths in percent, 88, 74, 60 and on down by 14, never below `min`.

**When to use it:** while one panel's data loads. Once it has loaded with nothing, show an empty state instead. Keep the
panel's header either way, so nothing jumps when the data arrives. Don't show it for less than a blink (render nothing
for fast loads), and don't use it for a whole page.

**Accessibility**
- By default it is `aria-hidden`: the surrounding UI already says what is loading.
- With a `label` it is `role="status"` holding that text, visually hidden (maia's `.visually-hidden`), so a screen
  reader announces it. It sets no `aria-busy`, which would hold the announcement back.
- **Motion:** reduced motion (the OS setting or maia's own), Calm and Performance mode stop the pulse and the shimmer;
  the spectrum rests faintly in place.
- Higher contrast (maia's setting or the OS one) gives a stronger hairline; forced colours use system colours and drop the shimmer.

**Tokens:** `--hairline-soft` (the lines), `--radius-pill`, `--ease`, the viviv spectrum (`--viviv-ecto`,
`--viviv-violet`, `--viviv-pink`). Knobs: `--skeleton-line` (line height, default 12px), `--skeleton-gap` (default
12px), `--skeleton-shimmer` (the gradient that drifts across; a brand sets its own), `--skeleton-speed` (one sweep,
default 2.4s).
