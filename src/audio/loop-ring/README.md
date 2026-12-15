# LoopRing

One loop track you can see: its waveform once round a ring (or along a flat strip) with a playhead, and its state
(recording, overdub, playing, stopped, muted) in colour.

```tsx
<LoopRing label="Track 1" detail="4 bars" state="playing" peaks={() => track.peaks()}
  position={() => track.at()} onPress={() => select(1)} pressed={sel === 1} caption="1 · playing" />
```

- `peaks()`: the loop's peaks, start to end (`{ lo, hi, count }`); read when it draws. `null` draws the bare ring.
- `state`: `empty`, `armed`, `recording`, `overdub`, `playing`, `stopped` or `muted`. Armed draws a dashed record ring;
  recording a record ring; overdub a tinted ring; stopped, muted and empty dim the wave.
- `position()`: the playhead, 0 to 1 (read every frame); `null` hides it.
- `progress()`: while recording, how far through the planned length it is (0 to 1): drawn as a growing arc. `null`
  for a free length.
- `variant`: `ring` (default) or `strip`, the same drawing flat for a narrow panel or a phone.
- `size`: the ring's diameter, or the strip's height (default 96).
- `colour`: the wave colour (any CSS colour or `var(--x)`). `reverse`: the loop runs the other way.
- `version`: bump it to redraw a still ring with new content (a cleared loop).
- `onPress` makes the ring and its caption one toggle button (select a track, press record); `pressed` shows it
  selected, `title` is its hover text. `caption` is a line under the ring (beside it in a strip).
- The waveform starts at the top and runs clockwise: each column is a short radial bar, out for the high peak and in
  for the low. A small tick marks the start.
- **Accessibility:** named "label: state, detail" ("Track 1: playing, 4 bars"). Without `onPress` the canvas is an
  image with that name; with it, the button carries the name and `aria-pressed`, and the canvas and caption are
  hidden from screen readers.
- **Motion:** 30 fps while it plays or records; 4 fps under Reduce Motion or Calm visuals, with no tail behind the
  playhead; 2 fps in Performance mode, with no glow, no tail and a plain tick for the playhead. One still frame while
  stopped, empty, hidden or offscreen. The button's hover fade is dropped under Reduce Motion.
- Colours: `--lr-wave` (else `--live`), `--lr-rec` (else `--error`), `--lr-dub` (else `--warn`), `--hairline-soft`
  for the ring; the button uses `--hairline-hover`, `--hairline-strong`, `--ink`, `--ink-dim`,
  `--focus-ring-outline` and `--focus-ring`.
- `ringFps`, `ringSegments`, `ringAngle` and `ringWords` are exported.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--loop-ring-ground`: default `rgba(0, 0, 0, 0.32)`.
- `--loop-ring-button-on`: default `rgba(255, 255, 255, 0.04)`.
