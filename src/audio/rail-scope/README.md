# RailScope

Added 16 Dec 2026 for ozo's satas, a saturation plugin whose drive runs on a battery that sags under load (design pass
`ozo-satas-page`, from `ozo-grit-page`). New in maia-ui, in Merope's style. The **ozo ports** folder in the gallery.

A scope of a short stretch of output: left and right overlaid, the input faint behind them, and the supply rails (+
and −) as dashed lines where the battery holds them now, labelled in volts on a nominal cell. As the rail sags you see
the wave flatten against it. It fills its box and does no DSP: the caller picks the stretch (a trigger on the input's
rising zero crossing keeps it still).

```tsx
<RailScope label="Scope: the output against the battery's rails" frame={() => scope.current} rail={() => meter.current.rail} />
```

## Props

- `label`: the spoken name (it is an `img`).
- `frame`: `{ input?, left, right? }` (samples, ±1 is full scale), or a callback polled each frame (null keeps the last).
- `rail`: 0..1 of full scale, or a callback; null hides the rails. Green above 0.6, amber above 0.35, red under.
- `volts`: what the full rail stands for in its text (default 9).
- `colors`: the left and right traces (default `--accent` and `--accent-2`).
- `glow` (default on), `performance` (no glow, 8 fps; also `<html data-performance="on">`), `fps` (default 30).
- `className`, `style` (give it a height: it fills its box).
