# SpectrumBars

A tiny level picture: a row of thin bars that follow real levels, for a mini player or a now-playing chip. No canvas,
just a span per bar scaled on Y.

```tsx
const levels = bandLevels(bins, 8); // bins from an AnalyserNode's getByteFrequencyData
<SpectrumBars levels={levels} active={playing} />
```

- `levels`: one 0..1 level per bar. Each bar shows at least 0.08, so a quiet bar never vanishes.
- `count`: how many bars (default: as many as `levels`, or 8). Missing levels show as the floor.
- `active`: false rests every bar at an even idle height (0.12), whatever the levels say. The bars are dimmer while idle.
- `height`: in px (default 18). `className`: added to the row.
- `bandLevels(bins, count, lo?, hi?)`: splits byte frequency data (0..255 per bin) into `count` log-spaced 0..1 bands.
  Pure, so it can run every frame.
- **Accessibility:** decorative by default (`aria-hidden="true"`). Pass `label` and it becomes `role="img"` with that name.
- **Reduce Motion:** the bars still follow the levels, without the 90 ms easing.
- Tokens: `--sb-color` (default `--accent`, then `currentColor`); `--sb-h` is set from `height`. An app can colour each
  bar on its own with `nth-child`. Its styles live in `src/styles/spectrum.css`.
