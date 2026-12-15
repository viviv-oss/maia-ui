# Slider, the Dial's way

New in maia-ui, 15 Dec 2026. The universal slider: `<Slider look="hardware">` (drawn by `HardwareSlider`). It is made
the way the Dial is: a recessed groove, a fill whose colours run along it, and a raised round thumb with a lit tip.

```tsx
<Slider look="hardware" label="Cutoff" value={v} min={0} max={100} step={1} defaultValue={60} display={`${v}%`} onChange={setV} />
<Slider look="hardware" label="Pan" value={pan} min={-1} max={1} step={0.01} origin={0} onChange={setPan} />   // fills from the middle
<Slider look="hardware" orientation="vertical" label="Level" value={l} min={0} max={1} onChange={setL} />
```

It moves like the Dial: drag (Shift for ten times finer), the wheel and trackpad, the arrow keys (Shift and
PageUp/PageDown for big steps, Home and End for the ends), and double-click, Delete or Backspace to reset to
`defaultValue`. A press on the groove jumps there first. It is one `role="slider"` with its value in words.

`look="line"` (the default) is still Merope's hairline slider on a native range.

## Tokens

Every part is a token. With none set it is plain: the accent on a quiet groove.

| Token | What it does | Falls back to |
| --- | --- | --- |
| `--slider-fill-1..3` | the fill's colour stops, fixed along the groove | `--dial-arc-1..3`, then the accent |
| `--slider-tip`, `--slider-tip-glow` | the thumb's indicator | `--dial-tip`, `--dial-tip-glow` |
| `--slider-ring`, `--slider-ring-width` | a ring on hover, focus or drag | `--dial-ring` (none) |
| `--slider-thumb` | the thumb's size (20px) | |
| `--slider-height` | the groove's thickness (6px) | |
| `--slider-length` | a vertical slider's height (160px) | |

A brand that colours its Dial gets matching sliders without setting anything else.
