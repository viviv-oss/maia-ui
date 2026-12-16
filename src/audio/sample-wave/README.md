# SampleWave

Ported 15 Dec 2026 from ozo (`modules/synths/sampler/SamplerPanel.tsx` @ ozo 02061b9), where a sampler's panel shows
the focused sound. The **ozo ports** folder in the gallery.

A loaded sample's waveform in maia-ui's `ScopeFrame`: a bar per pixel from the lowest to the highest sample, the play
region tinted, and the loop's two lines or the slice points (dashed) marked. Reversed, everything mirrors, as it will
sound.

```tsx
<SampleWave label="Kick · root C2 · 0.40 s" channels={sample.channels}
  start={v['region.start']} end={v['region.end']} loop={v['loop.on'] === 1} loopStart={v['loop.start']} loopEnd={v['loop.end']} />
<SampleWave label="Break · 8 slices" channels={clip.channels} slices={clip.slices.map((p) => p / clip.length)} />
```

| Prop | What it does |
| --- | --- |
| `label` | What it shows, in the corner and as the accessible name (an image). |
| `channels` | The sample's channels; the first is drawn. |
| `peaks` | Precomputed peaks, 0..1, drawn mirrored, when there are no `channels`. |
| `start`, `end` | The play region, 0..1 (either order). 0 and 1 by default. |
| `loop`, `loopStart`, `loopEnd` | Show the loop lines, and where they sit, 0..1. |
| `slices` | Slice points, 0..1: dashed lines, shown instead of the loop lines when there are any. |
| `reverse` | Draw everything mirrored. |
| `height` | 120 by default. |

- `waveColumns(data, cols)` and `waveMarks(props)` are the pure maths, exported for tests and other views.
- Calm: a still picture. It draws when its props or its size change and never animates.
- Tokens (in `sample-wave.css`): `--sw-wave` (the wave, `--ink`), `--sw-mark` (the region, loop and slices, `--accent`).
  Dark only.
