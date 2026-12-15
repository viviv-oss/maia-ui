# SessionGrid, ClipSlot and TrackHeader

New in maia-ui, 6 Dec 2026. Pieces for clip-launch music tools: a grid of launchable clips (tracks across, scenes
down) and a track header that also heads ClipLanes' lanes, so one song can be shown as a launch grid and as a
timeline. Brand-neutral: colours come from `--track-N` or the app (`--slot`); the grid never keeps time itself, the
app passes each slot's state.

Inspired by Ableton Live's Session View (2001), the clip-launch grid many music tools now share: the pattern only, no
code, names or artwork of theirs.

## SessionGrid

```tsx
<SessionGrid label="Session" tracks={[{ id: 'd', label: 'Drums', playing: true }, …]}
  scenes={[{ id: 'i', label: 'Intro', state: 'playing' }, …]}
  cell={(t, s) => song.clip(t, s) && { label, color, state: 'playing' | 'queued' | 'stopping' | 'stopped' | 'recording', progress, detail }}
  onLaunch={(t, s) => …} onStop={(t) => …} onLaunchScene={(s) => …} onStopAll={() => …}
  head={(track, t) => <TrackHeader label={track.label} onMute={…} onSolo={…} onArm={…} />} />
```

- Scene buttons sit on the left edge, a Stop per track along the foot, Stop all in the corner.
- An empty slot on a playing track shows a small square: pressing it stops that track.
- `queued` and `stopping` slots breathe (an inset ring) until the app's launch boundary. Reduce Motion (the OS, the
  comfort setting) and Performance mode hold a still dashed ring instead. The progress bar only moves when the app
  re-renders it.
- Keyboard: one tab stop for the slots. Arrows walk the grid, Home and End jump along a row, Enter or Space launches,
  Backspace or Delete stops the track, Shift+Enter launches the whole scene. Scene, Stop and Stop all are buttons.
- `role="grid"` with column headers (the tracks) and row headers (the scenes). Every slot is at least 44 px tall.
- `colWidth` (132) and `rowHeight` (44) set the size.

## ClipSlot

The cell on its own: `<ClipSlot cell={…|null} track="Bass" scene="Drop" trackPlaying onLaunch onStop />`. A real
`<button>`, `aria-pressed` while it plays, named "Low on Bass, Drop: playing, 4 bars" (`slotName`, `slotWords`).

## TrackHeader

`<TrackHeader label detail color muted soloed armed level onMute onSolo onArm onOpen inline />`: a colour edge, the
name (a button when `onOpen`), M, S and ● toggle buttons (only those with a handler, each `aria-pressed`) and a thin
level bar. `inline` lays the buttons beside the name for a lane head.

## ClipLanes lane heads

`ClipLanes` takes `laneHead={(lane, i) => <TrackHeader inline … />}` to put a header on each lane in place of the
plain label (set the column width with `--cl-head-w`, default 180 px). `rulerMarks(length, unitWidth, perBar = 4)`
gives ruler marks a bar apart, thinned as you zoom out so labels never crowd.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--session-slot`: default `rgba(255, 255, 255, 0.015)`.
- `--session-scene`: default `rgba(255, 255, 255, 0.035)`.
- `--session-track-header`: default `rgba(255, 255, 255, 0.03)`.
