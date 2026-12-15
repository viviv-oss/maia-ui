# OrbitView

Where each voice sits around the listener, seen from above: a room circle, a head with its nose to the front (up) and a
dot per voice.

```tsx
<OrbitView label="Space" dots={() => voices.map((v) => ({ id: v.id, label: v.name, x: v.x, z: v.z, y: v.y }))}
  caption="Equal-power fallback: CPU high" />
```

- `dots()`: a function, polled every animation frame while the view is on screen. Each dot is
  `{ id, label, x, z, y?, color? }`: `x` -1 (left) to 1 (right), `z` -1 (front, drawn up) to 1 (back), `y` -1 to 1
  height, shown as a bigger, brighter dot. Values outside -1 to 1 are clamped, then held inside the room's circle.
- `color`: any canvas colour or `var(--token)`. Without it the dots take the clip palette in order (`--track-0` to
  `--track-11`), then `--accent`.
- `size`: width and height in px (default 120). `caption`: small text under the view.
- `still`: draw once per prop change, with no animation loop.
- Helpers: `orbitPoint(dot, size)` (pixel position, radius and opacity), `orbitRoom(size)` (the room's radius),
  `orbitWords(dot)` ("lead left front", "pad centre", "bass right back above").
- **Accessibility:** a `figure` holding a canvas with `role="img"`, named by `label` and the dots in words, for example
  "Space: lead left front, pad right back". The name updates at most once a second; with no dots it says "no voices".
  The caption is a `figcaption`.
- **Reduce Motion:** draws once per prop change, as `still` does. It stops drawing while scrolled off screen.
- Tokens: `--ink-dim`, `--ink-faint`, `--hairline`, `--hairline-soft`, `--accent`, `--track-0` to `--track-11`;
  `--orbit-size` is set from `size`.
