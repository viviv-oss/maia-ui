# LoudnessReadout

Added 17 Dec 2026 for ozo's **Limil**, the mastering limiter. New in maia-ui. The **ozo ports** folder in the gallery.

A mastering meter's readouts in one strip: momentary, short-term and integrated loudness in LUFS (ITU-R BS.1770, as
the plugin measures them) and the highest true peak in dBTP. Under the numbers, a scale: short-term as a bar,
momentary as a thin tick, integrated as a diamond, and an optional target as a dashed line, with integrated's
distance from it ("+0.8 LU", "on target"). The true peak turns warm when it passes `ceiling`. An optional Reset clears
the integrated loudness and the peak (the plugin does the clearing).

```tsx
<LoudnessReadout momentary={m} shortTerm={s} integrated={i} truePeak={tp} ceiling={-1} target={-14} onReset={reset} />
```

Helpers: `lufsText(v)` ("-14.2", or a dash when there is nothing to read), `lufsPos(v, floor, top)` and
`targetText(integrated, target)`.

## Props

`momentary`, `shortTerm`, `integrated` (LUFS; -Infinity reads as a dash), `truePeak` (dBTP), `ceiling`, `target`,
`floor` and `top` (the scale, default -36 and 0), `onReset`, `label`, `className`, `style`.

- **Accessibility:** the scale is a `meter` for short-term loudness with a spoken value; the numbers are `dt`/`dd`
  pairs; Reset is a labelled button.
- **Reduce Motion:** the bar moves straight to its value.
