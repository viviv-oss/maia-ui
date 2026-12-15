# ClipView

A recorded clip's waveform (a sample, a loop, a chopped break, a capture) with slice markers, tinted regions, a
selected region and a glowing playhead, all in one canvas.

```tsx
<ClipView label="The break, sixteen slices" channels={[left, right]} height={140}
  markers={slices} regions={regions} selected={3} caption="Sixteen slices"
  position={() => (playing ? player.at() : null)} playing={playing} />
```

- `channels`: the clip's channels; `null` shows an empty screen.
- `markers`: slice lines, 0 to 1.
- `regions`: `{ start, end, tint?, faded? }`, 0 to 1. `tint` colours that region's wave and adds a faint wash (a
  reversed slice); `faded` draws it faint (a muted slice). The region under the playhead glows.
- `selected`: the index of the selected region, washed and underlined.
- `position()`: the playhead, 0 to 1, or `null` when stopped. Read every frame.
- `playing`: pass the playing flag, so the playhead loop wakes when playback starts.
- `palette`: `{ stops, core?, dim? }`; two to six `stops` sweep left to right through the wave. Without it, the
  `--cv-*` properties.
- `performance`: force Performance mode; else `<html data-performance="on">`.
- `caption`: a small line in the corner. `height` (default 120), `className`, `style`.
- **Cheap:** the wave, markers and tints are drawn once into a still layer, rebuilt only when the clip, size, palette
  or regions change. While playing, each frame is that layer, a glow and the playhead.
- **Accessibility:** the canvas is an image named `label` ("label, empty" with no clip). The caption is hidden from
  screen readers, so put what matters in `label`.
- **Motion:** the playhead runs at 30 fps; 4 fps under Reduce Motion, with no glow pulse; Performance mode draws a flat
  fill and a thin playhead at 8 fps. Nothing while stopped, offscreen or in a hidden tab. It runs on the shared frame
  loop.
- Colours: `--cv-1` to `--cv-4` (the sweep, `--accent` and `--accent-2` by default), `--cv-core` (playhead, `--ink`),
  `--cv-dim` (markers and centre line, `--ink-faint`), `--cv-ground`, `--cv-edge` (`--hairline-soft`), and
  `--ink-dim` for the caption. More contrast uses `--hairline-strong` and `--ink-dim`.
- `clipPeaks`, `regionAt`, `clipFps` and `ClipRenderer` are exported.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--clip-view-sheen`: default `inset 0 1px 0 rgba(255, 255, 255, 0.06)`.
