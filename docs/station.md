# OnAirDot and StationCard

New in maia-ui, 6 Dec 2026 (made for ozo fm's stations). A station list: channels you tune to, each always playing.

```tsx
<OnAirDot state="live" showLabel />
<StationCard title="Deep and dubby" line="Deep house, dub techno" state="synced"
  now="Dub techno · bar 12 of 48" progress={0.4} progressText="stop 2 of 4, 3:10 of 12:40" href="/s/deep-and-dubby" />
```

- **OnAirDot** `state`: `live` (a broadcast on air: red `--error`, slow pulse), `synced` (made in the browser on a shared
  clock: the live green, slow pulse), `off` (grey, still). It is `role="img"` named by `label` (default `ON_AIR_WORDS`:
  "On air", "Playing now", "Off air"); `showLabel` shows the words too.
- **StationCard**: an `article` named by its `h3` title, with the dot (words shown), `line` (what it plays), `now`
  (what is on now), an optional loop bar (`progress` 0..1, the `Progress` bar, named "<title>: loop", `progressText` as
  its `aria-valuetext`) and a Tune in button: a link with `href` (an empty href renders it disabled), a button with
  `onTune`. `current` marks the station playing here (`aria-current`, "Listening").
- Reduce Motion (the media query or `html[data-motion="reduce"]`) and Performance mode (`html[data-performance="on"]`)
  keep the dot still. The button is 44 px tall on touch screens. Dark only, like the rest of maia-ui.

## StationTile and StationGrid

New 7 Dec 2026 (ozo fm's stations home). A grid of stations where each tile is one tap target.

```tsx
<StationGrid label="Stations">
  <StationTile key="deep" title="Deep and dubby" glyph={<GlyphMark parts={DEEP} size={28} />} line="Deep house, dub techno"
    state="synced" now="Dub techno · bar 12 of 48" href="/s/deep-and-dubby" style={{ '--station-accent': '#7cf3ff' }} />
</StationGrid>
```

- **StationTile** is a link (`href`) or a button (`onTune`), the whole tile, at least 44 px. Inside: the `glyph` (any
  node, drawn in `--station-accent`), the on-air dot, the name, `line`, `now` (two lines at most) and the action word
  (`tuneLabel`, default "Tune in"; "Listening" when `current`, which sets `aria-current="page"` on a link or
  `aria-pressed` on a button).
- It is named in one sentence (`stationTileLabel`): "Tune in: Deep and dubby. Playing now: Dub techno, bar 12 of 48."
  The parts inside are hidden from screen readers, so nothing is read twice.
- **StationGrid** is a `ul` named by `label`, one `li` per tile: 2 columns, 3 when the grid is 640 px wide, 4 from
  960 px. It measures its own width (a container query), so it fits a dialog or a side column as well as a page.
- Colours are the app's: `--station-accent` (glyph, edge, action word) and `--station-accent-2` if the glyph uses one.
  The hover is a short colour change, off under Reduce Motion and Performance mode (which also drops the blur).
