# ContextRail

New in maia-ui, 7 Dec 2026 (`src/components/ContextRail.tsx`, `src/styles/context-rail.css`). A floating rail of glyph tabs at
the top of a page that grows downwards as the reader dives: level 1 the places, level 2 the current place's tabs, level 3
a tab's own views, like Miller columns on their side. The app owns the path and navigates; the rail draws and runs the keys.

```tsx
<ContextRail label="Places and views" levels={levels} onSelect={(level, id) => go(level, id)} onUp={up} />
// levels: [{ label: 'Places', items: [{ id, label, icon, badge, href, disabled, hint }], activeId }, …]
```

- Each level is a named list; the item on the path has `aria-current="page"`. Items with `href` are links (modifier-click
  still opens a new tab); without, buttons. One tab stop per row: the path item.
- Keys inside a row: arrows, Home, End (disabled items are skipped, no wrap). Escape calls `onUp`. `railDigit(key, items)`
  is the pure helper for Cmd+1..9 on the first row (the app binds the shortcut).
- `disabled` items are drawn dimmed, not links, skipped by the arrows: a place that is declared but not built yet.
- Rows above the last `keep` (default 2) fold to the path item and open on hover or focus (`railFolded`).
- Under 700 px only the current tab keeps its label. The underglow colour is `--context-rail-glow` (default `--info`).
- Rows slide in; none of it moves under Reduce Motion or Performance mode.
