# PaneTools

New in maia-ui, 7 Dec 2026. Controls for a page that fills one pane (an iframe, a review pane) where the pane, not the window, is what zooms, folds and pops up.

- `usePinchZoom(zoom, onZoom)`: a trackpad pinch (ctrl+wheel, Safari gesture events) and ⌘/Ctrl + − 0 zoom the document it runs in and stop the browser zooming the whole window. Run it inside the pane's own document. Apply the level with CSS `zoom` on the content (not on fixed bars).
- `ZoomControl`: − 100 % + Fit. Presets `ZOOM_STEPS`, range 50–300 %. `clampZoom`, `stepZoom`, `wheelZoom` are the pure maths.
- `CollapseCard`: a card with a header that folds it (`aria-expanded`). Controlled (`open`, `onOpen`), so a page can collapse or expand all. `actions` sit in the header; `marks` become `data-*` for styling (picked, default).
- `FloatingBar`: a sticky glass toolbar (`edge` top or bottom) that stays in view while the pane scrolls.
- `PaneOverlay`: a focus pop-up centred in the pane (it is `position: fixed`, so in a frame's page that is the pane). Escape or the backdrop closes, ← → step (`onPrev`, `onNext`), `zoom` scales its content. Focus returns to what opened it.

Dark only. Fades and the chevron turn are off under Reduce Motion and Performance mode.
