# LevelMeter

An audio level in dBFS: an RMS bar, an optional peak tick and a dB readout. Read-only.

```tsx
<LevelMeter label="Input" level={rms} peak={peak} />
<LevelMeter label="Mic" level={rms} floor={-48} hot={-6} showValue={false} />
```

- `level` and `peak` are linear amplitude, 0 to 1 (1 is full scale). The bar shows `level`; `peak` is a tick.
- `floor`: the quietest dBFS shown, default -60. `hot`: from this dBFS the bar and tick turn warm, default -3. The peak
  decides when there is one.
- `showValue={false}` hides the readout (the rounded dB, or −∞ for silence).
- `levelDb(linear, floor)` turns an amplitude into dBFS, held between the floor and 0. `levelPosition(db, floor)` says where
  it sits on the bar, 0 to 1. Both are exported.
- **Accessibility:** the track is a `meter` named by `label`, from the floor to 0, with the value in words: "-6 dB, peak
  0 dB", or "silent". The readout is hidden from screen readers, so it is not read twice.
- **Motion:** the bar eases over 0.08 s; it moves straight to the level under Reduce Motion.
- Tokens: `--live` (the bar), `--ink` (the peak tick), `--warn` (both, when hot), `--ink-dim` (the readout).

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--level-meter-track`: default `rgba(255, 255, 255, 0.12)`.
