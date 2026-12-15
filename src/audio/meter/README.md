# Meter

A plain level bar from 0 to 1: a thin line across, or stood up as a channel VU with a peak hold line.

```tsx
<Meter label="Output" value={rms} />
<Meter label="Pulse 1" value={rms} orientation="vertical" peak={hold} length={60} />
```

- `value`: 0 to 1; anything outside is held at the ends.
- `orientation`: `horizontal` (default, a 2 px line) or `vertical` (6 px wide, fills from the bottom, takes its height
  from the parent).
- `length`: the width (horizontal) or height (vertical) in px.
- `peak`: 0 to 1, drawn as a hold line. The app decides how long it holds.
- For a level in dBFS with a readout, use `LevelMeter`.
- **Accessibility:** a `meter` named by `label`, from 0 to 1; a vertical one says so with `aria-orientation`.
- **Motion:** the fill eases over 0.12 s; it moves straight to the value under Reduce Motion.
- Tokens: `--ink-solid` (the fill), `--live` (the peak line).

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--meter-groove`: default `rgba(255, 255, 255, 0.12)`.
