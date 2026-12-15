# Param and ControlGrid

One parameter, drawn as a Slider or a Knob with the same props, keys and screen-reader output, and the grid that switches
a group of them between the two.

```tsx
<ControlGrid title="Engine" columns="auto" minColumn={180} storageKey="engine">
  <Param label="Glow" value={glow} min={0} max={1} step={0.01} defaultValue={0.4} format={(n) => `${Math.round(n * 100)}%`} onChange={setGlow} />
  <Param label="Speed" value={speed} min={0.25} max={4} step={0.05} unit="×" onChange={setSpeed} />
</ControlGrid>
```

## Param

- `label`, `value`, `min`, `max` and `onChange` are required; `step` and `defaultValue` (double-click resets) are optional.
- **The value in words:** `format(value)` if given, else the number with no more decimals than `step` needs, then `unit`
  ("0.25 %", "210 °").
- **Which look:** `variant` (`slider` or `dial`) wins, then the surrounding ControlGrid, then `ParamDisplayProvider`, then
  `slider`.
- Dial only: `axis`, `onClick` (a press without a drag), `layout` (`stacked` or `beside`) and `look` (`line` or
  `hardware`). See the Knob.
- `disabled` and `effects` reach either look.
- **Accessibility:** either look is named by `label` and reads the same value text, so switching looks changes nothing for
  a screen reader.

## ControlGrid

- `columns`: 1 to 4 (default 3), or `auto` for as many as fit at `minColumn` px (default 200). Dial mode always packs as
  many knobs as fit.
- `display` and `onDisplay` control it; leave them out and it keeps its own choice, remembered under `storageKey` in
  localStorage.
- `title` heads it. The Sliders / Dials toggle shows when there is a title, a `storageKey` or `onDisplay`; `toggle` turns
  it on or off. The toggle is a radio group named "Title: control style".
- `ParamDisplayProvider value="dial"` sets the app-wide default; a grid's remembered choice still wins.
- Tokens: through the Slider and the Knob it draws.
