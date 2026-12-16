# GrainScope

Ported 15 Dec 2026 from ozo (`modules/synths/granular/GranularPanel.tsx` @ ozo 02061b9), where a granular synth's
panel shows it. The **ozo ports** folder in the gallery.

A granular synth's scope in maia-ui's `ScopeFrame`. The source's peaks sit faint behind a play head; the grains sounding
now float over them, across by where they read and up by their pitch (within two octaves), bigger and brighter as each
grain's window opens. A short fade of the last frame leaves trails, so the cloud reads as motion.

```tsx
<GrainScope label="Pad · root C4" peaks={sound.peaks} position={values.pos} spray={values.spray}
  grains={() => grainsFromFlat(engine.grains())} live={open} onActive={(on) => engine.setScope(on)} />
```

| Prop | What it does |
| --- | --- |
| `label` | What it shows, in the corner and as the accessible name (an image). |
| `peaks` | The source's peaks, 0..1, one per column, any count. Leave out for a live input. |
| `position` | The play position, 0..1. |
| `headFromEnd` | Draw the head from the right edge (a live or fed source, where 0 is now). |
| `spray` | 0..1 of the source: a faint band either side of the head. Optional. |
| `grains` | `() => readonly Grain[]`, polled each frame while live. `Grain` is `{ at, pitch, pan?, level }`. |
| `live` | Animate. Off, it draws one still frame and stops. |
| `onActive` | Called with true and false as it starts and stops animating, so a host reports grains only while seen. |
| `height` | 140 by default. |

- `grainsFromFlat(pts)` turns a worklet's flat `[at, pitch, pan, level, ...]` list into grains.
- Calm: nothing draws while idle or in a hidden tab. Live, about 15 frames a second with trails; with Reduce Motion,
  twice a second with no trails.
- Tokens (in `grain-scope.css`): `--gs-source` (the peaks, `--ink`), `--gs-head` (the head and spray, `--accent`),
  `--gs-grain` (the dots, `--accent`). Dark only.
