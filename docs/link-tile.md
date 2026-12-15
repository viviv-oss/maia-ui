# LinkTile

One whole-card link for a page of sites: a picture on top, then the name, one line, an optional note and the address in text.

```tsx
<LinkTile href="https://example.org" title="example" line="What it is, in one line." poster="/stills/example.jpg" clip="/clips/example.webm" note="PIN while in preview" />
```

- **Picture:** `poster` (a still), `glyph` (drawn when there is no poster), or `clip` (a short muted loop over its poster).
- **Loops** load only when wanted (the first load carries stills only). They play on hover or keyboard focus; on touch screens they play once the tile is mostly in view and stop after five seconds (WCAG 2.2.2). Under reduced motion, a page's still mode (`still`) or Save data, no video is drawn at all.
- **Accessible name:** the tile's own words. The picture is decorative (`aria-hidden`).
- **Links** open in a new tab with `rel="noopener"`; pass `external={false}` for same-site links.
- **Accent:** `--link-tile-accent` (falls back to `--accent`).
- Helpers: `linkTileMayPlay` and `shownAddress`, both pure.
- Styles: `styles/link-tile.css`.
