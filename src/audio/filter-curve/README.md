# FilterCurve

Added 16 Dec 2026 for ozo's satas, whose ladder filter shows its response with the left and right cutoffs apart when
they drift (design pass `ozo-satas-page`, where it was the stand-in LadderView). New in maia-ui, in Merope's style. The
**ozo ports** folder in the gallery.

A small read-only frequency response: log frequency across, dB up, grid lines at 100 Hz, 1 kHz and 10 kHz and the 0 dB
line. One or more curves, the first on top and filled faintly. It takes functions of frequency and does no DSP: the
caller supplies the maths. It fills its box and redraws when its props change. For an editable EQ use ResponseGraph.

```tsx
<FilterCurve label="Ladder Low Pass 24 dB at 2 kHz" lines={[
  { db: (hz) => ladderDb(hz, cutoffL), color: vivivHue(0) },
  { db: (hz) => ladderDb(hz, cutoffR), color: vivivHue(3), alpha: 0.8, fill: false },
]} />
```

## Props

- `label`: the spoken name (it is an `img`).
- `lines`: `{ db(hz), color?, fill?, alpha? }`; the first is filled unless `fill: false`.
- `minHz`, `maxHz` (default 20 and 20000), `range` ([top, bottom] dB, default [12, −48]), `marks` (grid frequencies).
- `className`, `style` (give it a height: it fills its box).
