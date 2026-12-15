<!-- StepSlider is new in maia-ui (15 Dec 2026): a discrete slider over named stops. -->
# StepSlider

A discrete slider over named stops (Off / Low / Medium / High). It has
the hairline Slider's look: a 2px track with an ink fill up to the current stop, hollow hairline dots ahead, solid
ink dots behind, and the current stop drawn as the slider's round thumb. Focus draws the holo spectrum ring around
the thumb.

```tsx
<StepSlider label="Effort" value={effort} onChange={setEffort}
  steps={[{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]} />
<StepSlider label="Detail" value={detail} onChange={setDetail} steps={LEVELS} showLabels hideLabel />
```

**When to use it:** three to about seven ordered levels. Use `Segmented` for unordered choices and `Slider` for a
continuous number.

| Prop | Type | Notes |
|---|---|---|
| `label` | string | names the slider; shown above it with the current stop unless `hideLabel` |
| `steps` | `readonly Option<T>[]` | the stops in order (`{ value, label }`, the same shape as Segmented's options) |
| `value` | `T` | the selected stop's value; an unknown value shows the first stop |
| `onChange` | `(value: T) => void` | never called with the current value |
| `showLabels` | boolean? | each stop's name under its dot, the current one in ink |
| `hideLabel` | boolean? | hide the label row (the slider is still named) |
| `disabled` | boolean? | |
| `className`, `style` | | on the root |

**Using it**
- Right and Up step forward, Left and Down back. PageUp and PageDown move a quarter of the stops (at least one).
  Home and End jump to the ends. Keys are only swallowed when they are slider keys; the rest reach the page.
- A press anywhere on the track (it has a taller invisible hit area) lands on the nearest stop and moves focus to
  the slider, so the keys keep working. Dragging moves stop by stop.
- The maths is exported for hosts and tests: `stepSliderIndex`, `stepSliderClamp`, `stepSliderKey`,
  `stepSliderNearest`, `stepSliderPercent` and `stepSliderNext` (the value a key moves to, or null when nothing
  would change).

**Accessibility**
- One focusable `role="slider"`, named by `label`, with `aria-valuemin` 0, `aria-valuemax` (stops - 1),
  `aria-valuenow` (the index) and `aria-valuetext` (the stop's name). The label row, track and stop names are
  `aria-hidden`, so nothing is read twice.
- Disabled: `aria-disabled`, out of the tab order, presses and keys ignored.
- Not colour alone: past, current and ahead stops differ by shape (filled, larger thumb, hollow ring).
- Reduced motion, Calm and Performance mode: the fill and dots change at once with no transition. Higher contrast
  gives a stronger track and dots; forced colours use the system ones, with an outline for focus.

**Tokens:** `--step-slider-ring` (the focus ring, a gradient; default `--accent` to `--accent-2`),
`--step-slider-fill` (the fill and passed dots; default ink at 0.7), `--step-slider-track` (the track hairline), `--step-slider-halo` and `--step-slider-drop` (the thumb's
halo and drop shadow, the same as Slider's thumb).
Otherwise it reads `--ink*`, `--hairline-hover`, `--field`, `--ease`, `--control-value`, `--label-gap` and `--font`.
Its label row uses the Slider's `.slider-head`, `.slider-label` and `.slider-value`, so it lines up with Sliders in a
form. Dark only.
