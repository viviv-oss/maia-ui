# StepPads

Lanes of step pads, a lane per row, like a drum machine or a grid controller's view.

```tsx
<StepPads label="Pattern 00" playhead={step} onToggle={(lane, i) => flip(lane, i)} lanes={[
  { id: 'k', label: 'Kick', steps: [1, 0, 0, 0, 0.5, 0, 0, 0] },
  { id: 'h', label: 'Hat', steps: [0, 0, 1, 0], muted: true, color: 'var(--accent)' },
]} />
```

- `lanes`: each has an `id`, a `label` and `steps`, one value per step. 0 is off; above 0 is on, brighter the closer it is
  to 1 (a velocity). A shorter lane is filled with off pads to the longest.
- A lane's `color` lights its pads in that colour; `muted` dims the lane.
- `playhead`: the step playing now, lit down every lane.
- `beat`: steps per beat, default 4. The first pad of each beat is accented.
- `size`: the pad edge in px, default 28.
- `onToggle(laneId, step)`: called when a pad is pressed. Without it the pads are read-only.
- **Keys:** one pad takes focus at a time. The arrows move between pads and lanes, Home and End go to the ends of a lane,
  Space or Return presses the pad.
- **Accessibility:** a `grid` named by `label`; each lane is a `row` with its name as the `rowheader`; each pad is a button
  with `aria-pressed`, named "Kick, step 1". Read-only, the grid has `aria-readonly` and the pads `aria-disabled`.
- **Motion:** the pads' colour eases over 0.08 s; none under Reduce Motion. Hover changes the edge colour only.
- Tokens: `--pad-on` (default `--ink-solid`, or the lane's colour), `--live` (the playhead), `--hairline`,
  `--hairline-hover`, `--ink-dim`, `--text-sm`, `--focus-ring-outline`, `--focus-ring`.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--step-pad`: default `rgba(255, 255, 255, 0.04)`.
