# TransferCurve

Added 16 Dec 2026 for ozo's lowol, a split bass processor whose band strips each show their clipper's curve (design pass
`ozo-lowol-page`, variant A with B's live curve). New in maia-ui, in Merope's style. The **ozo ports** folder in the
gallery.

A small read-only view of a clipper or waveshaper: input level across, output up, both from −span to +span. Behind
the curve: the centre cross, dotted full-scale lines and a dashed identity line (what "no change" looks like). The curve
is drawn in the band's hue, and a dot rides it at the input level now. It draws what it is given and does no DSP.

```tsx
<TransferCurve label="Top band clipper: Diode Si" curve={(x) => diode(x * drive)} point={() => meter.current.dot}
  size={58} color={vivivHue(2)} glow={look === 'holo'} />
```

## Props

- `label`: the spoken name (it is an `img`).
- `curve`: a function of the input, or output values sampled evenly from −span to +span (read with straight lines
  between samples, held at the ends). It is sampled once per pixel when it or the size changes, so pass a stable
  function (`useMemo`) for a curve that hasn't changed.
- `point`: the input level now, where the dot sits on the curve. A number, or a callback polled each frame (null hides
  the dot). Out-of-range levels are held at the edge.
- `span`: the axes run from −span to +span (default 1.2, room to see past full scale; the full-scale lines are dotted).
- `size`: 40 to 168 px (default 58); outside that it draws at the nearest.
- `color`: the curve's and dot's colour, any CSS colour or `var(--x)` (default the accent). It also tints the ground.
- `glow`: the glow under the curve and dot (default on). Turn it off for a Plain look.
- `performance`: no glow, the dot at 8 fps. Also read from `<html data-performance="on">`.
- `fps`: frames per second for a live `point` (default 30).
- `className`, `style`.

## Motion and live drawing

- A live `point` (a callback) is drawn on animation frames at `fps`; a number draws only on changes.
- Reduce Motion (`prefers-reduced-motion`, or `<html data-motion="reduce">`) keeps the dot but drops the glow.
- It pauses in hidden tabs. `<html data-live="always">` keeps it drawing in a plugin window whose WebKit thinks it is
  hidden (a timer stands in for stalled animation frames), as ResponseGraph does.

## Helpers (pure)

`transferAt(curve, x, span)`, `sampleTransfer(curve, n, span)` ([input, output] pairs), `transferPoint(x, y, size,
span)` (where a value sits in the box), `transferSquash(curve, x)` (output as a share of input: 1 untouched, under 1
clipped back), `clampTransferSize(px)` and `TRANSFER_SIZES`.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--transfer-curve-ground`: default a 6 % wash of the curve's colour.
- `--transfer-curve-ground-solid`: in Performance mode, default `--surface-field`.
- `--transfer-curve-edge`: default `--hairline-soft`.
- `--transfer-curve-grid`: the centre and full-scale lines, default `--hairline-soft`.
- `--transfer-curve-identity`: the identity line, default `--ink-faint`.
