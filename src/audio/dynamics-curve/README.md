# DynamicsCurve

Added 17 Dec 2026 for Viviv Audio's **Level**, **Voxov** and **Limil**. New in maia-ui, in Merope's style. The **ozo
ports** folder in the gallery.

A dynamics processor's static curve on dB axes: input across, output up, from `floor` to 0 dBFS, a grid every 12 dB,
the "no change" diagonal dashed behind, a tick on both axes at the threshold, and a dot riding the curve at the input
level now. Read-only; it does no DSP. For a clipper's curve on linear axes, use TransferCurve.

```tsx
<DynamicsCurve label="Curve: 4 to 1 from −18 dB" curve={(x) => x - reductionDb(x, thr, ratio, knee)}
  point={() => meters.current.inDb} threshold={thr} size={160} />
```

## Props

`label`, `curve(inDb) → outDb` (sampled once per pixel when it changes: pass a stable function), `point` (a number or a
callback polled each frame; null hides the dot), `threshold`, `floor` (default −60), `size` (64 to 240, default 120),
`color`, `performance`, `fps`, `className`, `style`.

## Helpers (pure)

`dynamicsPoint(inDb, outDb, size, floor)`, `sampleDynamics(curve, n, floor)`, `clampDynamicsSize(px)`, `DYNAMICS_SIZES`.

## Colour tokens

`--dynamics-curve-ground`, `--dynamics-curve-ground-solid` (Performance mode), `--dynamics-curve-edge`,
`--dynamics-curve-grid`, `--dynamics-curve-identity`.
