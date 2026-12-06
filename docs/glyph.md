# GlyphMark

New in maia-ui, 6 Dec 2026. A tiny one-idea icon drawn from shape data the app passes in, readable at 16 and 22 px.

```tsx
<GlyphMark parts={FM_PARTS} size={22} look="line" tint="var(--track-7)" />
<GlyphMark parts={FM_PARTS} size={32} look="hub" tint="var(--track-7)" spin={playing} label="FM synth" />
```

- **Shapes are the app's.** `parts` are `{ el, a, fill?, detail?, dim? }` on a square grid (`grid`, default 48): `el` is
  an SVG element name, `a` its geometry. Colour never goes in `a`; it comes from the look.
- **Looks** (`GLYPH_LOOKS`): `line`, strokes and dots in one `tint`; `duo`, two tones, a soft tinted body under closed
  shapes and the back layers (`dim`) in the `ink`; `hub`, the glyph inside a small ring with a tick on it, like a reel
  seen through a cassette window.
- **Small sizes:** `detail` parts are dropped below `detailFrom` (24 px); strokes are optical (`glyphStrokePx`: about
  1.5 px at 16, 1.6 at 22, 1.75 at 32, 2.3 at 64), so a glyph keeps the same weight next to text at any size.
- **Motion:** only `hub` moves, and only with `spin` (the tick turns once every 4 s). Under Reduce Motion, or with
  `reducedMotion`, it stands still. Nothing else animates.
- **Access:** decorative by default (`aria-hidden`); give `label` when no visible name sits beside it.
- **Brand-neutral:** maia-ui carries no colours. `tint` and `ink` default to `currentColor`; an app passes its own
  tokens (ozo passes its spectrum).
- `glyphShapes(parts, look, tint, ink)` returns the SVG children only, for placing a glyph inside your own SVG.
- `TrackHeader` takes `icon` (e.g. a GlyphMark), drawn before the name in the track's colour.
