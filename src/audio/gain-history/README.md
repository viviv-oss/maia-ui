# GainHistory

Added 17 Dec 2026 for Viviv Audio's **Level** compressor (and Voxov's strip). New in maia-ui, in Merope's style. The
**ozo ports** folder in the gallery.

A compressor's last few seconds, scrolling right to left, on one dB scale: the input level as a dim filled area, the
output as a line over it, and the gain reduction hanging from the top in the warm accent, with the reduction now as a
big readout in the corner. Give it `threshold` and `onThreshold` and the threshold is a dashed line with a tag the
person drags (within 10 px of the line, so a stray click doesn't move it) or moves with the arrow keys (Shift: tenths;
Page Up and Down: 6 dB). It draws what it is given and does no DSP.

```tsx
<GainHistory label="Gain reduction history" sample={() => meters.current} threshold={thr} onThreshold={setThr}
  width={640} height={240} seconds={4} />
```

## Props

- `label`: the spoken name (the drawing is an `img`; the threshold, when draggable, a vertical `slider`).
- `sample()`: `{inDb, outDb, grDb}` now, polled once per frame (null: silence). The history scrolls at `fps`.
- `threshold`, `onThreshold(db)`: the line, and dragging it.
- `seconds`: history across the width (default 4). `floor`: the bottom, dBFS (default −60).
- `width`, `height`: px (defaults 480 and 180). `color`: the reduction's colour (default `--accent-warm`).
- `fps` (default 30), `performance` (no glow, 15 fps; also `<html data-performance="on">`), `className`, `style`.

## Motion and live drawing

It always scrolls while shown (a still history would say nothing), at the speed of the clock rather than of the frames
drawn, so a throttled or stalled frame clock still moves it right. Reduce Motion drops the glow. It pauses in hidden
tabs; `<html data-live="always">` keeps it drawing in a plugin window whose WebKit thinks it is hidden.

## Helpers (pure)

`historyY(db, height, floor)` and `historyDb(y, height, floor)`, `grDepth(gr, height, floor)`,
`thresholdHit(y, threshold, height, floor)`, `grText(gr)` ("−4.2 dB") and `GainRing` (a fixed ring of frames).

## Colour tokens

`--gain-history-ground`, `--gain-history-edge`, `--gain-history-grid`, `--gain-history-in` (the input's fill),
`--gain-history-out` (the output line), `--gain-history-threshold`, `--gain-history-readout`. Unset, it keeps its look.
