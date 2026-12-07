# RailColumns

Columns that grow out of a left rail, like a column browser. `RailColumns` is the strip, `RailColumn` one column
(title, glyph, back button, tools, body). The app owns the path and what each column holds; `foldCount(widths, room)`
says how many early columns to fold to a 48 px glyph header so a deep path fits on a tablet. `float` draws the strip
over the page (pushes nothing); without it the strip is a flex item. Escape closes the last column (`onUp`).
Brand-neutral, tokens only, still under Reduce Motion. First used by the ozo pops panel design pass (ozo-pops-panel-2, A).
