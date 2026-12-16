# WavetableView

Ported 15 Dec 2026 from ozo (`modules/synths/wavetable/TableView.tsx` @ ozo 02061b9), where the wavetable synth shows
its table. The **ozo ports** folder in the gallery.

One frame of a wavetable in a `ScopeFrame`: the frame at the position drawn bright in the theme's ink, and nine frames
across the table faint behind it, so the table's shape across positions shows at a glance. The corner caption names
the table and the frame ("Basic morph · frame 23 of 64").

It takes the frames as data and knows nothing about any engine.

```tsx
<WavetableView frames={table.frames} position={position} name="Basic morph" />
```

| Prop | | |
| --- | --- | --- |
| `frames` | `readonly ArrayLike<number>[]` | The table, first frame to last; each one single cycle, -1..1, any length. |
| `position` | `number` | 0..1. Between two frames the view crossfades them, as an oscillator reads them. |
| `name` | `string?` | The table's name, before the frame number in the caption. |
| `ghosts` | `number?` | Steps of faint frames behind (at 0, 1/n ... 1). Default 8, so nine; 0 for none. |
| `height` | `number?` | Default 130 px. |

Helpers, exported for tests and for pages that draw their own: `frameAtPosition(frames, position)`,
`frameNumber(position, count)`, `wavetableCaption(name, position, count)`.

- Nothing moves on its own. It redraws only when the frames, the position or the height change, so there is no motion
  for Reduce Motion to stop.
- It is one picture for a screen reader: `role="img"`, named "Wavetable, " plus the caption.
- Tokens: the trace is `--ink`; the frame is ScopeFrame's (`--surface-sunken`, `--scope-frame-sheen`). No CSS of its own.
