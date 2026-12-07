# FindBar, `createFindInPage`, `setFinding`

New in maia-ui, 7 Dec 2026. Find in page for apps whose shell has no browser find (a WKWebView app).

- `FindBar`: draws the field, "3 of 12", previous, next, close, and `emptyAction` (shown only when a query matches
  nothing, e.g. "Search everywhere in ⌘K"). Enter next, Shift+Enter previous, Escape close. The bar is `data-find-skip`.
- `createFindInPage({ root?, skip? })`: `search(q, keep?)` finds every match (case-insensitive, plain text) and highlights them with the
  CSS Custom Highlight API (`::highlight(find)`, `::highlight(find-current)`; no markup is touched); `go(i)` expands the collapsed
  cards around match `i` (by their own heading button), scrolls it to the middle (no animation under Reduce Motion) and lights it.
- `setFinding(on)`: while on, `Collapsible` mounts its children even when closed, so their text can be found. Call it with the
  bar's `open`.
- `findLabel`, `stepIndex`: the count text and the wrapping step.

Not found: text inside inputs, scripts, `display: none` branches, and anything under `data-find-skip`.
