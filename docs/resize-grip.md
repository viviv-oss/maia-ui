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

- **Drag** it (the panel's parent must be `position: relative`, or fixed/absolute, since the grip sits on its edge). A host class can override that default placement.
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

The panels stay monochrome; handles are where the accent shows. ResizeGrip's pill is one hue (`--handle-1`), filled with a radial gradient so the short pill is not a flat chip. A light glow of that same hue comes up when the pointer is near and fades when it leaves. DragOutGrip's dots and a FloatPanel's resize corner take the accent, subtle at rest and full on hover. Dragging the pill (or moving a panel)
grows a thin, tapered line from the centre that fades toward the edges and draws back on release; grabbing the dots
gives them one quick shimmer instead. It's a single `transform`, so there's no layout; under
reduced motion or calm it just appears.

| Variable | Default | What |
|---|---|---|
| `--handle-1`, `--handle-2`, `--handle-3` | the divider's `--divider-light`… (else `--accent`) | DragOutGrip and the float corner; the resize pill uses `--handle-1` only |
| `--handle-rest` | `0.5` | how strong DragOutGrip and the float corner are at rest; the resize pill stays fully filled |
| `--handle-grow` | `0.32s` | how fast the drag line grows |
| `--handle-pill-border` | `1.25px` | unused on the filled resize pill |
| `--handle-shimmer` | `0.45s` | the grip's shimmer on grab |

Generic, holo and ozo grips are the same components: the generic grip takes `--accent`; a theme that sets the
divider's colours (holo, ozo, viviv.io) gets them on every handle too, or sets `--handle-1..3` to differ. maia-ui ships
no brand colours: each app keeps its own stops in its theme.
