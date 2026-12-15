# ResizeGrip

New in maia-ui, 14 Dec 2026 (made for holo-arsenal's gallery dock). A thin grip on one edge of a panel that changes
its size. The app owns the size and where it is kept; the grip clamps it.

```tsx
<div id="dock" style={{ position: 'relative', height }}>
  <ResizeGrip label="Resize the settings" edge="top" value={height} min={180} max={innerHeight * 0.7}
    defaultValue={400} onChange={setHeight} controls="dock" />
  …
</div>
```

- **Drag** it (the panel's parent must be `position: relative`, or fixed/absolute, since the grip sits on its edge).
- **Keys** while it has focus: an arrow away from the panel grows it and toward it shrinks it, 16 px a step
  (`step`), Shift for four steps; Home and End go to `min` and `max`; Enter puts `defaultValue` back.
- **Double-click** puts `defaultValue` back.
- **Assistive tech** hears a separator named by `label`, with its value in pixels.
- **Touch:** a 44 px strip to hit; with a mouse, 12 px, and a short pill you can see.
- `gripKey()` and `clampSize()` are the key and clamp rules, exported for tests and other grips.

## Collapsible `actions`

`<Collapsible actions={…}>` puts buttons (small IconButtons) in the header row after the chevron, the chevron's size
and vertically centred with it. They are outside the toggle, so pressing one never folds the section.

## Handles carry the accent

The panels stay monochrome; handles are where the accent shows. ResizeGrip's pill, DragOutGrip's dots and a
FloatPanel's resize corner take the accent, subtle at rest and full on hover. While dragging, a thin line grows from the
handle's centre out to both edges and draws back on release. It's a single `transform`, so there's no layout; under
reduced motion or calm it just appears.

| Variable | Default | What |
|---|---|---|
| `--handle-1`, `--handle-2`, `--handle-3` | the divider's `--divider-light`… (else `--accent`) | the colours, a gradient when they differ |
| `--handle-rest` | `0.5` | how strong at rest |
| `--handle-grow` | `0.32s` | how fast the drag line grows |
| `--handle-line` | `64px` | the drag line's length on a row grip |

A theme that sets the divider's colours (holo, ozo, viviv.io) gets the same colours on every handle.
