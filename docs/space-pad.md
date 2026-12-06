# MapSpacePad and SpacePad (6 Dec 2026)

One control, two views of the same points.

- **Map**: the XYPad, unchanged (two axes, semantic zoom with `zoomMarks`).
- **Space**: `SpacePad`, a 3D view. Points sit at x, y and a third axis z. A fourth value `w` (0..1) shows as colour
  along a `palette`. Parents (points with no `parent`) are families: soft colour clouds with labels that always show.
  The puck is a glowing orb you drag on its own z plane. A dotted thread drops to the floor so its height reads.

A Segmented **Map / Space** toggle sits in the header, remembered per device (`storageKey`, default
`maia:map-space:<label>`). Going to Space unfolds the flat field into the box. Going back flattens it, then shows the
Map. At `flat = 1` the projection is exactly the XYPad layout, so the two read as one thing. Under Reduce Motion
this is a cut.

## Using it

```tsx
import { MapSpacePad, visitHeat, exploreTarget, heardCount } from 'maia-ui';

<MapSpacePad label="Genre matrix" x={x} y={y} z={z} display={readout} onChange={(x, y, z) => …}
  points={points /* SpacePoint[]: id, label, x, y, z, w?, parent?, heat?, loved? */}
  xAxis={['slow', 'fast']} yAxis={['dark', 'bright']} zAxis={['sparse', 'dense']} wAxis={['dry', 'airy']}
  palette={['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a']} trail={recent} kept={moments} footer={<…/>} />
```

`SpacePad` on its own: `import { SpacePad } from 'maia-ui/space-pad'`. Do not import it from the main entry: it is
kept out of it so pages that never open Space never load it. MapSpacePad loads it with `React.lazy` the first time
Space is chosen.

## Controls in Space

- Drag (left button, one finger): move the puck on its plane. The drag is solved against the turned axes, so it
  follows the finger (`spaceDrag`).
- Tap a point: go there.
- Scroll, the depth slider, `[` `]` or PageUp/PageDown: move along z.
- Right-drag, two fingers, Alt+drag or Alt+arrows: turn the view. Home resets it.
- Arrow keys: x and y (Shift: 10%).
- The field is `role="slider"`, and its `aria-valuetext` is the readout plus all three axes in words (`spaceWords`),
  e.g. "UK drill. slow to fast 62%, dark to bright 40%, sparse to dense 70%".

## Visits (fog of war) and Explore

- `visitAdd(log, weights, seconds)` shares listening time across a blend.
- `visitHeat(seconds)` gives a soft 0..1 heat on a log scale.
- `heardCount(log, ids)` counts points heard for 20 s or more.
- `exploreTarget(points, log, from)` picks the nearest least-heard point. Unheard ones come first, then nearer ones,
  so a route heads for the next new neighbourhood rather than the far corner.
- A point's `heat` draws as a soft glow in both views; unvisited points are dimmer in Space. `loved` draws a small
  star.

## Labels

- Both views place labels in pixels: XYPad through `zoomMarks(…, { fieldPx })`, Space through `spaceZoom`.
- A narrow rail hides more labels than a wide panel.
- Labels near either edge anchor inward (`data-edge` on XYPad marks), so they never run past the field.
- A long readout wraps.
- Dragging never selects text: `user-select: none` on the fields, and preventDefault on pointerdown.

## Cost and comfort

- Canvas 2D with a small perspective projection: no WebGL, no libraries.
- It draws only when something changes (props, drags, camera easing, the slow idle turn), at 30 fps at most. In
  Performance mode it draws at 8 fps with a 1× pixel ratio.
- Nothing is drawn offscreen or in a hidden tab.
- Reduce Motion, Calm visuals and Performance mode stop the idle turn and the glows.
- If drawing a frame takes over 40 ms in most of the first 24 frames, `onWeak` fires and MapSpacePad falls back to the Map with a note. The flatten lands within 0.7 s even where frames stall.

Tests: `tests/space.test.tsx`. Gallery card: `gallery/space.tsx`. First used by ozo fm's genre matrix.
