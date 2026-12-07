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
