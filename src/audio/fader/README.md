# Fader

A vertical console fader for one parameter: a thin track, a fill and a cap, the value above and the name below.

```tsx
<Fader label="Bus A" value={db} min={-60} max={6} step={0.5} display={`${db} dB`} defaultValue={0} onChange={setDb} />
```

- `label`, `value`, `min`, `max`, `display` (the value in words) and `onChange` are required. `step` defaults to 0.01.
- **Moving it:** drag the cap up or down (Shift: ten times finer), click the track to jump there, or scroll.
- **Keys:** the arrows step, Shift+arrows and Page Up and Down move a tenth, Home and End go to the ends.
- `defaultValue`: double-click puts it back.
- `disabled` takes it out of the tab order.
- **Accessibility:** a vertical `slider` named by `label`, with `aria-valuetext` set to `display`. A wide invisible grab
  area sits round the thin track.
- **Motion:** the cap's colour eases on hover, focus and drag (colour only, never size); no easing under Reduce Motion.
- Tokens: `--ink-dim`, `--ink-faint`, `--mono`, `--radius-pill`, `--hairline-strong`, `--hairline-hover`,
  `--focus-ring-outline`, `--focus-ring`.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--fader-track`: default `rgba(255, 255, 255, 0.07)`.
- `--fader-fill`: default `rgba(246, 246, 243, 0.32)`.
- `--fader-cap`: default `linear-gradient(rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.08))`.
- `--fader-cap-shadow`: default `0 4px 10px rgba(0, 0, 0, 0.5)`.
- `--fader-cap-hover`: default `linear-gradient(rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.14))`.
