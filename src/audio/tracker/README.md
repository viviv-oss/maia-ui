# TrackerGrid, MacroGraph, ClipLanes, SongMap, TrackerStack and TrackerBar

The pieces of a music tracker: the pattern grid, a per-tick macro editor, an arrangement of clips on lanes, a whole
song as a heat map, and two layout helpers.

## TrackerGrid

The pattern grid: a row per line, a column per channel, each column split into fields (note, instrument, volume,
effects).

```tsx
<TrackerGrid label="Pattern 1" columns={channels} fields={FIELDS} rows={64} cell={(r, c) => pattern[r][c]}
  cursor={cursor} selection={sel} playRow={playRow} editing={edit} onCursor={setCursor} onSelect={setSel}
  onKeyDown={keys} header={(c) => <MuteSolo channel={c} />} />
```

- `fields`: `{ id, label, width }` in characters, the same in every column. `cell(row, col)` gives one string per
  field; a field of only dots, dashes and spaces reads as empty (`isEmptyField`).
- `columns`: `{ id, label, sub?, muted?, color? }`. `header(col)` adds content to a column's head (mute and solo, a
  meter).
- `cursor`: `{ row, col, field }`. `onCursor` gets a clicked field. `selection` and `onSelect`: drag, or Shift-click
  from the cursor, to select; `null` clears.
- `playRow`: the lit row (the playhead). `focusRow` (default the cursor's row) stays centred, or with
  `centred={false}` is only scrolled into view.
- `beat` and `bar` (default 4 and 16) accent rows; `editing` shows the cursor in the edit colour; `rowLabel` (default
  two hex digits); `height` (default 420).
- **Keys:** the app wires them through `onKeyDown`; the grid takes focus as one element.
- **Accessibility:** a `grid` named `label` with row and column counts, naming the cursor's field with
  `aria-activedescendant`. Each field is a `gridcell` named "column field text" (or "empty"), selected ones
  `aria-selected`; the playing row is `aria-current`.
- Rows are memoised, so moving the playhead redraws only the two rows it leaves and enters.

## MacroGraph

A per-tick sequence (volume, arpeggio, pitch, duty): one bar per tick, drawn with the pointer, with loop and release
markers on a strip under the bars.

```tsx
<MacroGraph label="Volume macro" values={vol} min={0} max={15} onChange={setVol} onCommit={pushUndo}
  loop={loop} release={rel} onLoop={setLoop} onRelease={setRel} playStep={step} />
```

- `values`: integers in `min` to `max`. `onChange` fires while drawing; without it the graph is read-only.
  `onCommit` fires at the end of a stroke or key change (an undo point). A stroke sets every step it crosses.
- `loop`, `release` with `onLoop`, `onRelease`: click the strip for the loop, Shift-click or Alt-click for the
  release, click a marker again to clear it.
- `playStep`: the lit step while a note plays. `bipolar`: bars grow from a zero line (arpeggio, pitch).
- `format` (the spoken value), `height` (default 120), `color`, `showLabel` (default true).
- **Keys:** one tab stop. Left and Right move between steps, Home and End to the ends, Up and Down change the value
  (Shift a quarter of the range), Page Up and Page Down a quarter, L sets or clears the loop, R the release.
- **Accessibility:** a group named `label`; each bar is a vertical `slider` named "Step 3, loop", valued with
  `format`. Read-only bars are `aria-disabled`.

## ClipLanes

An arrangement: lanes on a unit timeline (rows, beats), each clip a block you move between lanes, resize (to repeat a
pattern), duplicate, delete and open.

```tsx
<ClipLanes label="Arrangement" lanes={lanes} length={160} unitWidth={4} clips={clips} ruler={bars}
  playhead={play} loop={loop} snap={16} onSelect={select} onOpen={open} onMove={move} onResize={resize}
  onDuplicate={duplicate} onDelete={remove} onSeek={seek} onLoop={setLoop} />
```

- `lanes`: `{ id, label, muted?, color? }`; a lane's clips take its `color`, else `--track-n`.
  `laneHead(lane, i)` replaces the plain label (a track header with mute, solo and arm).
- `clips`: `{ id, lane, start, length, label, repeatEvery?, notes?, fx?, selected? }` in units. `notes` draw as a
  mini piano roll, `fx` as an effect lane, `repeatEvery` as seams.
- `length` (units shown), `unitWidth` (px per unit), `ruler` (`{ at, label }` bar marks), `height` (lane height,
  default 72).
- `snap` (default 1) or `snapTo(unit)` (snap to boundaries, such as frames) for moves and resizes.
- **Pointer:** drag a clip to move it (a ghost shows; reported only on drop), drag its right edge to resize,
  Shift-, Cmd- or Ctrl-click to add to the selection, double-click to open. Click the ruler to seek, drag on it to
  set the loop, Alt-click it to clear the loop.
- **Keys:** one tab stop on the clips. Left and Right move the clip, Up and Down change lane, Shift with Left or Right
  resizes, Alt with Left or Right walks to the next clip on the lane, Return opens, Cmd or Ctrl D duplicates, Delete
  or Backspace removes.
- **Accessibility:** a group named `label`; each lane is a list; each clip a button with `aria-pressed` for selected,
  named "label, from 32 for 16, repeats 4 times".

## SongMap

A whole song at a glance: one band per lane, each unit lit by how much happens there, with frame marks, a lens on the
window being shown and the playhead.

```tsx
<SongMap label="Song" lanes={lanes} playhead={play} lens={{ start: 0, end: 64 }} marks={[32, 64]} onSeek={seek} />
```

- `lanes`: `{ label, values, color?, muted? }`, `values` 0 to 1 per unit. Without a colour, lane n uses `--track-n`
  so the map matches the arrangement.
- `playhead`, `lens` (`{ start, end }`), `marks` (frame boundaries), `height` (default 88). A click calls `onSeek`.
- **Keys:** arrows move a focus mark (Shift 16), Page Up and Page Down 16, Home and End jump, Return or Space seeks
  there.
- **Accessibility:** one `slider` named `label`, valued "Row 12 of 128, playing 4". The canvas and lane labels are
  hidden from screen readers.

## TrackerStack and TrackerBar

`TrackerStack` stacks tracker pieces with the library's section spacing; a Note or Help right after a piece sits close
under it as its caption. `TrackerBar` is the transport row: a PlayButton (or Transport) with its controls and a note;
with a `label` it is a named group.

## Motion and colours

- **Reduce Motion:** the grid and lanes scroll without smoothing, and clips, macro bars and rows change without
  transitions.
- Colours: `--tg-cursor` (`--info`), `--tg-edit` (`--error`), `--tg-play` (from `--live`), `--tg-col` per column,
  `--macro-on` (`--ink-solid`), `--clip` per lane (the lane's `color`, else `--track-n`, else `--info`),
  `--map-on` (`--ink-solid`), `--live` for playheads,
  `--track-0` to `--track-11`, `--field`, `--glass-strong`, the ink and hairline tokens, `--warn` (release marks, the
  effect lane), `--focus-ring-outline` and `--focus-ring`. Sizes: `--tg-row` (22 px), `--tg-gap`, `--tg-colpad`, `--cl-ruler`
  (28 px).
- `isEmptyField`, `strokeSteps` and `snapUnit` are exported.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--tracker-grid`: default `rgba(255, 255, 255, 0.02)`.
- `--tracker-row-beat`: default `rgba(255, 255, 255, 0.025)`.
- `--tracker-row-bar`: default `rgba(255, 255, 255, 0.055)`.
- `--macro-bars`: default `rgba(255, 255, 255, 0.03)`.
- `--macro-cell`: default `rgba(255, 255, 255, 0.025)`.
- `--macro-mark`: default `rgba(255, 255, 255, 0.04)`.
- `--clip-lanes`: default `rgba(255, 255, 255, 0.02)`.
- `--clip-lanes-ruler`: default `rgba(255, 255, 255, 0.03)`.
- `--song-map`: default `rgba(255, 255, 255, 0.02)`.
