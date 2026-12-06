# OrbitField and OrbitTray

A top-down well drawn in one canvas: rings (bands of radius), gates on each ring as spokes, a hole at the centre
(optionally a wormhole), and bodies orbiting with motion trails. Gates flash when the host says one was crossed.
Built for welew, ozo's gravity-well sequencer; any orbit or polar picture can use it.

```tsx
import { OrbitField, OrbitTray } from 'maia-ui';

<OrbitTray label="Engines" tokens={[{ value: 'fm', label: 'ziriz', hue: 0.2 }]} armed={armed} onArm={setArmed} />
<OrbitField
  label="The well"
  wells={[{ hole: 0.08, rings: [{ outer: 1, gates: [0, 0.25, 0.5, 0.75], label: '4/4' }] }]}
  bodies={() => coins}            // read every drawn frame: { id, well, r 0..1, theta turns, hue 0..1, size, glow }
  flashes={() => recentCrossings} // { well, ring, angle, t: performance.now() ms when it should flash }
  live={playing}
  armed={armed}
  onDrop={(d) => addCoin(d)}      // { well, r, theta, spin turns/s (+ clockwise), fall radius/s (+ inward), payload }
  drawGates={drawing}
  onGate={({ well, ring, angle }) => toggleGate(well, ring, angle)}
/>
```

## Interaction

- **Drop by dragging** (desktop): drag an `OrbitTray` token onto the field. The drag's last 120 ms over the field is a
  flick: `spin` and `fall` in the drop.
- **Drop by arming** (touch, keyboard): press a token to arm it, then press-and-flick in the field.
- **Select** a body by clicking it (`onSelect`); Escape clears.
- **Draw gates**: with `drawGates`, a click on a ring calls `onGate` with the place; the host adds or removes a gate.

## Look and cost

- Angles are turns, 0 at the top, clockwise. Radii are 0..1 of the well's radius. Several wells sit side by side.
- The ground is a purple funnel (`palette.funnel`) with contour lines packed tighter near the hole, drawn once per
  resize into its own layer. Rings and bodies sweep `palette.stops` (default: the iridescent four-stop spectrum).
- The shared frame ticker (`frameLoop.ts`), capped at 30 fps, paused offscreen and in a hidden tab; `live={false}`
  draws once and rests.
- **Performance mode** (`performance` or `<html data-performance="on">`) and **Reduce Motion**: plain dots, no trails
  or glow, 6 fps. **Calm visuals**: no trails.
- The canvas only draws. Hosts keep their own timing (welew schedules notes on the audio clock).

## Pure helpers

`fieldLayout`, `fieldPolar`, `fieldPoint`, `flickSpeed`, `ringIndexAt`, `snapAngle`, `orbitFieldMode`, `spectrumAt`,
`orbitFieldWords`; tested in `tests/orbit-field.test.tsx`.

## Accessibility

The canvas is a focusable image whose name lists each well's rings and where every body is (updated every two seconds
while live); the caption is a polite live region. The tray is a listbox of buttons. Hosts should offer the same
actions as plain controls (welew's side panel).
