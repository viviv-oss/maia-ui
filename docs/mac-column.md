# MacColumn

New in maia-ui, 18 Dec 2026. A left inspector column for 3D editing. The options shown are the ones for the thing being added: Size (grid unit, X Y Z, measurements), General (magnets, lip, scoop, wall thickness), and an Elements list.

- **ColumnSlider:** a compact slider with a round handle, for the column.
- **ControlHandle:** an axis drag for X, Y or Z. Shift is finer. Keys match a slider.
- Pass a new `title` and `sections` when the subject changes.

`ColumnSlider`, `ControlHandle`, `MacColumn`, `columnSnap` and `columnKey` export from `maia-ui`. Notes in `src/layout/mac-column/README.md`.
