# maia-ui notes

Material for the real docs later. Written 4 Dec 2026.

## Why it exists

The author named Merope the gold standard for the UX these tools should feel like. maia-ui holds Merope's tokens, styles and
generic components so every tool (Maia, Sterope, the labs) shares one look, and Merope's player stays its own.
The rule is in `~/sandbox/AGENTS.md` and `~/.config/opencode/AGENTS.md`: use maia-ui first; build a missing component
here, in Merope's style, then use it.

## Decisions

- Copied from Merope at `df1621e` (tag `snapshot/flow-engine`); every file names its source, and a test enforces it.
- Renamed Merope-specific classes: `.player-card` → `.glass-card`, `.prefs-panel` → `.glass-sheet`, `.prefs-*` →
  `.sheet-*`. The sheet no longer floats by default (`--float` pins it top-right as in Merope).
- The body no longer hides overflow; full-bleed apps add the `maia-fullbleed` class.
- New named tokens for values Merope repeated inline (`--live`, `--ink-solid`, `--shadow-sheet`).
- React is a peer dependency only.

## Using it

Projects link it (`"maia-ui": "link:../maia-ui"`, Bun makes a symlink). With Vite, dedupe React
(`resolve.dedupe: ['react', 'react-dom']`), allow the folder (`server.fs.allow: ['.', '../maia-ui']`) and point React's
types at the project's own copy in `tsconfig.json` `paths`. Sterope is the working example.

## Built here for Sterope

Select, Segmented, NumberField, Keycap, ChoiceList (mood picker), Collapsible, GroupLabel, CopyButton, Meter,
ScopeFrame, and the icons Stop, Copy, Check, Shuffle, Plus, Volume.

## Built here for the splash site

LinkButton: an anchor styled as the primary CTA, the hairline pill or no chrome; with no href it renders disabled
(focusable, `aria-disabled`, a tooltip saying why) instead of a broken link.

## Built here for ava (6 Dec 2026)

Tabs, Checkbox, RadioGroup, RangeSlider, Stepper, Progress and ProgressRing, Badge, EmptyState, Dropzone, Table, Dialog,
ConfirmDialog, Menu, Dropdown, Tooltip, ToastStack, Combobox, Param; Slider gained fine Shift+drag, double-click reset,
big key steps and a vertical form; Select gained stacked and bare layouts; ControlGrid gained the Sliders / Dials switch
and auto columns; Knob turns on both axes and with the wheel.

Decisions:
- One size scale (`scale.css`) instead of editing Merope's rules in place, so the Merope files stay close to their
  source. Sized buttons drop Merope's built-in `margin-top` on `.hero-cta` and `.text-button`; the bare classes keep it.
- Type and spacing are tokens; ava raises them for more room (asked for "more room to breathe").
- New class names avoid ones apps already use (`.menu`, `.toast`, `.dialog`, `.tag`): `popover-*`, `toast-card`,
  `modal`, `badge`.
- Progress motes are CSS only (four tiny dots per bar) so many can be on screen.

## Not checked yet

Narrow widths, the Tauri shell, reduced motion in the OS.

## Built here for ozo's command center (6 Dec 2026)

OutputLog: a command's live output. Monospace body that stays on the newest line while the reader is at the bottom
(scroll up and it stops following), keyboard-scrollable (the body takes focus), a status line that is the only thing
announced (`role="status"`; the log itself is `aria-live="off"`, so a screen reader is not flooded), and a running dot
that holds still under Reduce Motion. It keeps the last `max` lines.

## Built here for pipip's tracker (6 Dec 2026)

StepPads: lanes of toggle pads (a drum machine or grid controller's view). A `role="grid"` with one tab stop; arrows
move between pads, Home and End go to a lane's ends, Space or Enter presses. Each pad is a button with `aria-pressed`
and a name ("Kick, step 5"). A step's value 0..1 is drawn as brightness (a velocity); `playhead` lights a column,
`beat` accents the first pad of each beat, a lane can be `muted` (dimmed) or take its own `color`. Without `onToggle`
the grid is read-only (`aria-readonly`, pads `aria-disabled`).

Meter takes `orientation="vertical"` (a channel VU, filling from the bottom, height from its parent or `length`) and
a `peak` hold line. Pads and meter fills hold still under Reduce Motion.

## Built here for ozo's Instruments page (6 Dec 2026)

LevelMeter: an audio level in dBFS. The bar is the RMS on a -60..0 dB scale (`floor` changes it), a 2px tick marks the
peak, and a readout sits beside it. It turns warm (`--warn`) from -3 dBFS. Read-only, `role="meter"` with the dB value
and an `aria-valuetext` such as "-18 dB, peak -9 dB" (or "silent"), so a screen reader hears the level, not a fraction.
`levelDb` and `levelPosition` are exported for pages that draw their own. Reduced motion drops the bar's transition.

## Built here for ozo's additive synth (6 Dec 2026)

BarDraw: a row of bars you draw with the pointer (a harmonic spectrum, a drawbar set, a row of step values). Press
and drag across to draw; a fast stroke fills every bar it passed along a line (`strokeBars`, exported). A
`role="group"` with one tab stop; each bar is a vertical `role="slider"` with its own name (`barLabel`) and value
text (`format`). Left and Right move between bars, Up and Down change one (Shift or Page Up/Down a tenth), Home and
End set off or full. `ghost` draws a second set faintly behind (spectrum B under A), `dimFrom` dims bars past a
count, `color` takes an app's colour, `onCommit` fires once per stroke. Without `onChange` it is read-only.

## Built here for a music tracker (6 Dec 2026)

Four pieces in `Tracker.tsx` / `tracker.css`, brand-neutral (colours by prop or CSS var: `--tg-col`, `--macro-on`,
`--clip`, `--map-on`):

- **TrackerGrid**: the pattern grid. Rows of columns (channels), each split into fields (note, instrument, volume,
  effects). One focusable `role="grid"` that names the cursor's field with `aria-activedescendant`; each field is a
  `gridcell` read as "Pulse 1 Note C-4" or "… empty" (dots and dashes are empty, `isEmptyField`). The app handles
  every key through `onKeyDown`; the grid handles the pointer: click sets the cursor, drag or Shift-click selects.
  `focusRow` stays centred (FT2 style, padding above and below), or with `centred={false}` is only scrolled into
  view. Beat and bar accents, a lit playhead row, an edit-mode cursor colour, and a `header(col)` slot for mute, solo,
  scopes and meters. Rows are memoised on their text and flags, so a moving playhead redraws two rows.
- **MacroGraph**: a per-tick sequence (volume, arp, pitch, duty) of integers in `min..max`, drawn with the pointer
  (`strokeSteps`, exported), `bipolar` from a zero line. A strip under the bars places the loop (click) and release
  (Shift- or Alt-click) markers; on the keyboard, L and R at the focused step. Each step is a vertical slider; one
  tab stop. `playStep` lights the step a playing note is on.
- **ClipLanes**: an arrangement. Lanes on a unit timeline, clips as buttons (one tab stop) with a mini piano roll,
  an optional effect lane and repeat seams. Drag to move (between lanes too) or drag the right edge to resize; a
  ghost follows and `onMove`/`onResize` fire only on drop. Keys: arrows move, Up/Down change lane, Shift+arrows
  resize, Alt+arrows walk between clips, Enter opens, Cmd/Ctrl+D duplicates, Delete removes. The ruler seeks on a
  click and sets a loop on a drag (Alt-click clears). Snap to a step or to the app's own boundaries (`snapTo`). The
  playhead and loop run down every lane.
- **SongMap**: a whole song as a heat map on a canvas, a band per lane, frame marks, a lens rectangle and the
  playhead. One `role="slider"`: arrows move a focus mark (Shift 16), Home/End, Enter seeks; a click seeks.

Reduced motion: no smooth scrolling and no transitions (the grid jumps to the row).

Spacing pass (6 Dec 2026, "more padding", "especially around the play button"): every gap in the tracker pieces uses
the spacing tokens. Grid rows are 22px, fields sit 1.2ch apart (`--tg-gap`), columns have `--space-3` side padding and
roomier headers; MacroGraph shows its label (turn off with `showLabel={false}`) with room around bars, strip and
caption; ClipLanes lanes default to 72px with a 28px ruler and padded clip labels; SongMap defaults to 88px with
padding. New layout pieces: **TrackerStack** (pieces `--space-5` apart, a following Note or Help sits `--space-3`
under its piece as a caption) and **TrackerBar** (the transport row: PlayButton and note centred, `--space-4` apart,
on the content's left edge).

## CaptureButton (6 Dec 2026)

Asked for by ozo's capture (a look-back buffer on every synth page, "really like how daws let you capture midi"). A
record-style `outline-pill` with a ring around its dot: the ring fills with `held / window` and glows `--live` while
the buffer listens. Under it a quiet caption ("listening back 42 s of 60 · Shift+R", or `offText` when the buffer is
off) that is the button's `aria-describedby`; it is not a live region because it ticks every second, so the app
announces the saved result. `busy` shows "Saving…" and disables it; `verb="watching back"` for video. `captureFill`
is exported for custom meters. Reduced motion drops the glow.

## Routing: RoutingMatrix, SendKnobRow, ChannelStrip (6 Dec 2026)

Asked for by ozo's bus and routing core ("build an entire bus and routing system"). `RoutingMatrix` puts sources
down the side and destinations across the top: one tab stop, arrow keys, Home/End, Enter or Space to toggle. A filled
dot is the main output, a ring is a send (its arc is the level; blue when pre-fader), a diamond a sidechain key. The
app decides what is allowed: `allowed(row, col)` returns `true` or the reason, and a refused cell is hatched,
`aria-disabled` and titled with that reason (a loop, a channel as a target). Dragging a routed cell along its row calls
`onMove` (the app crossfades the route). `SendKnobRow` is a strip's sends as `Knob`s, each with a Pre toggle.
`ChannelStrip` stacks name, inserts, sends, pan, a vertical `Meter` beside the `Fader`, M and S, and the output slot;
`still` (pass `useReducedMotion()`) swaps the moving bar for a rounded dB reading. Tests in `tests/routing.test.tsx`;
the gallery's Routing section.

## XYPad semantic zoom: zoomMarks, mark presence and tiers (6 Dec 2026)

Asked for by ozo fm's genre matrix ("make it dynamic so subgenres phase in and out as it could get dense but as the
cursor gets closer"). `XYMark` takes `presence` (0..1: opacity, and a scale from 0.5 to 1), `tier` ('parent' marks
are bigger and brighter, 'child' smaller) and `showLabel: false` (the dot stays, the label fades). `zoomMarks(points,
cursor, options)` is the pure helper: parents always show, a child fades in as the cursor comes within `reach` (fully
in at `near`), labels go to the parents and the nearest `labels` children, nearest first, and any label that would
overlap one already placed is hidden. Reduce Motion drops the scaling and keeps the fade. Tests in
`tests/xyzoom.test.tsx`; the gallery's XY pad card has a semantic-zoom pad.

## Built here for phone testing over Tailscale (6 Dec 2026)

ShareLink: a link to open on another device, with Copy and a QR toggle (the code is dark on light, so a phone camera
reads it on a dark page), and QrIcon. `maia-ui/qr` (`qrMatrix`, `qrSvg`, `qrText`): a dependency-free QR encoder (byte
mode, level M, up to 213 bytes), plain JavaScript so pages without a build step can load it; `qrText` prints a code in
a dark terminal. `maia-ui/tailnet` (server only): this machine's tailnet name read at runtime from
`tailscale status --json` (cached, never written in a repo), `shareUrl` and `links` for a port, and the guard for
owner-only routes: `localOrOwner(hostname, headers)` passes a loopback request, or one through `tailscale serve` to
this machine's own name whose `Tailscale-User-Login` (set by Tailscale, client copies overwritten) is the login this
machine is signed in as; `originHere` passes write Origins on loopback or https on the tailnet name. Tailnet only:
never Funnel.

## TiltCard (6 Dec 2026)

A tile that leans toward the pointer in 3D (perspective, a little lift and shadow) and springs back; a finger dragging
across it tilts it on touch, and keyboard focus inside it (or inside `focusRoot`, such as the card it sits in) holds a
gentle fixed tilt. It draws no colour: apps add their own light through the CSS variables it writes (`--tilt-x`,
`--tilt-y`, `--tilt-on`, plus `--tilt-rx`, `--tilt-ry`, `--tilt-lift`) or the `onTilt` hook, which a shader can follow.

Decisions:
- The spring runs on requestAnimationFrame only while the tile moves, and writes the variables straight onto the
  element, so a grid of tiles is free while idle and React never re-renders per frame.
- Reduce Motion: no tilt or lift; `onTilt` still reports active, so the app can show a static highlight instead.
- Decorative unless given `label` (then `role="img"`).

Not checked: Safari's 3D transforms on very old versions; a stylus held without pressure.

## Commands and panels (6 Dec 2026)

For shortcuts, command palettes, right-click menus and cheat sheets in the viviv tools (first user: ozo).

- `maia-ui/src/keys.ts`: chords as strings ("Mod+Shift+."). `parseChord`, `normalizeChord`, `chordFromEvent`,
  `chordMatches`, `chordParts`, `formatChord`, `isMacLike`. Mod is Command on a Mac and Control elsewhere; letters,
  digits and punctuation come from `event.code`, so Option or Shift never change the key ("?" is stored as Shift+/).
- `Kbd`: a chord as keycaps (⌘⇧. on a Mac, Ctrl Shift . elsewhere).
- `ShortcutRecorder`: click, press the new keys; Escape cancels, Backspace clears, Reset when it differs from the
  default; `check` returns a clash warning the app writes.
- `CommandPalette`: a controlled dialog (combobox + listbox). The app filters and ranks; the palette shows chords,
  groups, a breadcrumb for a sub-list and extra field tools.
- `ContextMenu`: sections at a point, flipped to stay on screen, with an optional find field the app answers.
  (`Menu` with `at` stays for plain menus.)
- `DockPanel` and `snapDock`: a panel docked left, right, bottom, in a corner or floating; a tab (or a one-line strip),
  open, or full. Dragging the header snaps it to the nearest corner or edge; `edges={false}` keeps a HUD to corners.
  The app keeps side, state and position.

Tests in `tests/command.test.tsx` (they import the two files directly). Gallery: `gallery/command.tsx`.
Not checked: VoiceOver reading of the palette's active option; non-US keyboard layouts beyond the physical-key rule.

## MediaFrame and MonthCalendar (6 Dec 2026)

Built for ozo's command center marketing section (the promo gallery and its post calendar).
- `MediaFrame`: one still or loop at its own aspect ratio (from `width` and `height`, so the box holds its shape before
  it loads), its size under it. `alt` is required. Loops (`.mp4`, `.webm`, `.mov`, or `kind="video"`) play muted,
  looped and inline; with reduced motion they hold still and show controls. `onOpen` makes the frame a button with
  `aria-pressed` for `selected`. `maxHeight` caps the drawn height and the width follows the ratio.
  Since 7 Dec 2026: `poster` (a still of the loop, shown while it loads and, under reduced motion, instead of the
  loop: an image with the same alt, no video, no controls), `reducedMotion` (overrides the OS and comfort setting) and
  `fill` (fills the parent's width and crops to the ratio, for previews in cards and banners). Made for viviv.io's
  showcase passes, where every loop needs a still fallback.
- `MonthCalendar`: a month of day buttons (44 px tall) with marks by `YYYY-MM-DD` (`count` dots, `done`, a `tone`, a
  `title`), today outlined, the picked day lit. Each day's name says the date, today, how many are planned and the
  title. Previous and next month are IconButtons. `today` is passed in; weeks start on Monday unless `weekStart={0}`.
  `monthDays(month)` and `shiftMonth(month, n)` are exported for tests and callers.
- Styles: `src/styles/media.css`. Gallery: `gallery/media.tsx`. Tests: `tests/media.test.tsx`.

## OrbitView (6 Dec 2026)

Built for ozo's Space panel (experimental 4D spatial mode). `OrbitView` shows where each voice sits around the
listener, from above: a room circle, a head with its nose to the front (up), a dot per voice by x (left/right) and z
(front -1, back +1), sized and lit by height y. `dots` is polled every animation frame while on screen; with Reduce
Motion (`useReducedMotion`) or `still` it draws once per prop change and runs no loop (the sound is unaffected). Canvas
in the page's colours (dots default to the `--track-N` palette). `role="img"`, named "Space: lead left front, pad right
back", updated at most once a second. Pure helpers `orbitPoint(dot, size)` (clamped to the room circle), `orbitRoom`
and `orbitWords`. Styles in `glass.css` beside XYPad; tests in `tests/orbit.test.tsx`; gallery card in `gallery/kit.tsx`.

## SpectrumBars (6 Dec 2026)

A tiny level visual for mini players and now-playing chips: a row of thin CSS bars, each a span scaled on Y, no canvas.
`bandLevels(bins, count)` turns an AnalyserNode's `getByteFrequencyData` into log-spaced 0..1 bands. Idle (or
`active={false}`) it rests as short even bars. Decorative unless given a `label`. Colour from `--sb-color` (the accent
by default); an app can colour each bar with `nth-child`. First used by viviv.io's ozo fm mini player.

## OutputScope (6 Dec 2026)

A live output visualiser for an audio engine, drawn into one canvas from the engine's own AnalyserNode (it never makes
one). Views, from a Segmented toggle (`views` limits them; one view hides it; `storageKey` remembers the choice):
**wave**, an auto-scaled, triggered oscilloscope (`scopeGain`, `findTrigger`), so a quiet signal still shows its
shape, with the peak envelope as a faint band and the RMS level as two guide lines; a second source (a layer) draws as
a dim trace; **spectrum**, log-frequency (`logBands`, 30 Hz to 16 kHz, a +3 dB/octave tilt, bins mapped from −100 to −24 dB), a smoothed filled curve
with peak hold; **both**, stacked (the default from 120 px tall; split half and half); **waterfall**, a scrolling spectrogram.

Colours: the `palette` prop (`stops` swept left to right as a slowly drifting gradient, `core`, `dim`) or the `--os-*`
custom properties, which default to the accent tokens. The floor grid and scanlines are static CSS layers.

Cost: one ticker for every scope on the page, capped at 30 fps; nothing runs when not `live`, offscreen
(IntersectionObserver) or in a hidden tab; 4 fps after half a second of silence. Buffers, gradients (16 sheen phases)
and the waterfall's colour table are made on resize, so a frame allocates nothing. `outputScopeCost()` reports each
live scope's ms per frame and fps. Comfort: Reduce Motion (OS, or `<html data-motion="reduce">`) draws at 2 fps with
no drift; Calm visuals (`data-calm="on"`) stops the drift; Performance mode (`performance` prop, or
`<html data-performance="on">`) draws one plain line at 8 fps with no glow and hides the decoration layers.

Accessibility: a labelled group; the canvas is an image named for its view; a `role="meter"` level readout (dB RMS and
peak) updates four times a second (`readout={false}` keeps it for screen readers only). Tests in
`tests/output-scope.test.tsx`; gallery card in `gallery/kit.tsx`.

## ResponseGraph (6 Dec 2026)

A big frequency-response editor for EQs and filters (`src/components/ResponseGraph.tsx`, `src/styles/response-graph.css`),
one canvas, log frequency across (20 Hz to 20 kHz by default) and dB up (+-18 by default). It does no DSP: the app
passes the curves, so the line on screen is whatever its filters really do. It draws:
- **curves**: per-node curves (dim) and one `main` curve (glow and a faint fill);
- **shades**: a range between two curves, such as a dynamic band's travel;
- **spectra**: pre (filled) and post (a line) analyser curves on their own dBFS scale (`spectrumRange`, default -96..0);
- **marks**: frequency regions with a label, such as "another track masks this";
- **nodes**: the handles, with a tag, colour, an off state, a fixed-gain flag (cuts) and a live `dynamic` tick that
  shows how far a dynamic band has moved.

Gestures: drag a handle (Shift fine), wheel over it for width (`onQ(id, factor)`), double-click empty space to add,
Alt-click to switch a node off or on, double-click a node to zero its gain. `onGesture('start' | 'end')` brackets a
drag for one undo step. Keyboard: the canvas takes focus; Tab and Shift-Tab pick handles (focus leaves at either end),
arrows move (Shift fine), `[` and `]` change width, Delete removes, Space or Enter toggles, Escape lets go. A polite live
region reads out the picked node in plain words (`describeNode`).

Cost: fast data (spectra, moving shades, dynamic ticks) comes from a `live()` callback polled by one shared ticker,
capped at `fps` (30), paused offscreen and in hidden tabs; React only re-renders on edits. Performance mode (`performance`
prop, or `<html data-performance="on">`) caps it at 8 fps and drops the glow and fills (plain lines, plain numbers);
Reduce Motion drops the glow. Pure helpers (`freqToX`, `xToFreq`, `dbToY`, `yToDb`, `freqGrid`, `hitNode`,
`formatHz`, `formatDb`, `describeNode`) are tested in `tests/response-graph.test.tsx`; gallery card in
`gallery/kit.tsx`. Colours from tokens, or `--rg-accent`, `--rg-grid`, `--rg-spectrum-pre`, `--rg-spectrum-post`,
`--rg-mark`. First used by ozo's dynamic EQ.

## SearchDeck (6 Dec 2026)

A dense, keyboard-first search surface for power users (`src/components/SearchDeck.tsx`, `src/styles/search-deck.css`),
beside `CommandPalette` for when one list isn't enough. Brand-neutral: the app finds, ranks, previews and runs.

- **Modes:** `mode="overlay"` (a modal dialog over a scrim; `open`, `onClose`) or `mode="page"` (an inline region).
- **Results:** `items` already ranked; `section` groups them (first-seen order, sticky titles), `kind` is a right-hand
  tag, `pinned` marks a pin, `chord` shows a key. `deckSections()` is exported.
- **Scopes:** `scopes` (`{ id, label, prefix?, count? }`) draw as chips; the active one shows in the field. Typed
  prefixes are the app's to parse (call `onScope`). Tab and Shift+Tab cycle; Backspace in an empty field leaves it.
- **Preview and actions:** `preview(item)` draws the pane beside the list (under it below 720 px). `actions(item)`
  lists what the active result can do: Enter runs the first, Mod+Enter the second, Right (caret at the end) or Mod+.
  opens the list for Up/Down/Enter, and any action's own `chord` runs it directly.
- **Keys:** Up/Down, Ctrl+N/P, PageUp/PageDown (five), Mod+Up/Down (ends). Escape backs out one level at a time:
  action list, typed text, scope, crumb (`onBack`), then close.
- **Comfort:** Performance mode (`data-performance="on"`) drops the blur and the pop for a solid ground; Reduce
  transparency makes it opaque; Reduce Motion is global. Rows are 28 px (36 px under 720 px for touch).

Tests in `tests/search-deck.test.tsx`. Gallery: the SearchDeck card in `gallery/command.tsx`.
Not checked: VoiceOver reading of the action menu; a real touch run on a phone.

## OutputScope height handle, and the shared frame loop (6 Dec 2026)

`resizable` puts a slim handle under the screen (a `separator`: drag, arrow keys in 10 px steps, Shift for 40, Home
and End, double-click to reset), clamped to `minHeight` and `maxHeight` (72 and 420) and remembered under
`storageKey + ':h'`. Both mode now splits the height half and half, and starts from 120 px. The ticker, the
visibility observer and the comfort and Performance attributes moved to `frameLoop.ts`, shared with ClipView.

## ClipView (6 Dec 2026)

A recorded clip's waveform (a sample, a loop, a chopped break, a capture) in one canvas: `channels`, `markers`
(slice lines as faint hairlines), `regions` (each optionally `tint`ed, e.g. reversed slices, or `faded`, e.g. muted),
`selected` (washed and underlined) and `position()` (the playhead, read per frame; pass `playing` so it wakes). The
waveform is a filled min/max shape (`clipPeaks`) swept with the palette's stops, with a soft glow and an outline,
drawn once into an offscreen layer and rebuilt only when the clip, size, palette or regions change. While playing each
frame is one drawImage, the region under the playhead brightened (its slice of the layer added again, a slow pulse)
and the playhead as a glowing line. 30 fps cap on the shared ticker; nothing runs when stopped, offscreen or hidden.
Reduce Motion: 4 fps, no pulse. Performance mode: a flat fill and a thin playhead at 8 fps. Colours from `palette` or
`--cv-*`. Tests in `tests/clip-view.test.tsx`; gallery card in `gallery/kit.tsx`. For samplers, loopers, capture bars.

## DockDeck and DockWindow, BufferWave and TrimView, and the row padding fix (6 Dec 2026)

**DockDeck / DockWindow** (`src/components/Dock.tsx`, `dock.css`): many floating tool panels at once, out of the way
but easy to get to. Wrap the app in `<DockDeck page={route} storageKey="app.dock.v1">`; put each tool in a
`<DockWindow id title strip defaultSide>`. Open, close, toggle and fold from anywhere with `dockDeck(key).toggle(id)` /
`.fold(id)` (a header button, a command palette, a phone menu). Each window docks to an edge (left, right, bottom), a
corner, or floats; drag the header to move it. Two or more on the same edge or corner share a zone, stacked or as tabs
(the ⧉ / ☰ button on the zone's bar). Folded, a window is a one-line strip (`strip` may hold controls). Idle fade: after
`idleMs` (6 s) with the pointer away, no focus inside and nothing dragged, the panels dim to 18%; the pointer coming
within 48 px of a panel, a deck key, or the corner peek button (44 px on a phone) brings them back. H shows or hides
every panel, Shift+H is a clean view (the peek button too); pass `keys={null}` and call `toggleAll()` /
`toggleClean()` from the app's own registry instead. The layout (open, side, fold, position, zone mode, front tab) is
kept per page and per machine in localStorage, with the last layout used anywhere as a new page's start. Performance
mode and Reduce Motion: no fade animation. Pure parts tested in `tests/dock.test.tsx`; gallery card `gallery/dock.tsx`.

**Colour-mapped controls** (DockPanel `accents`, `DOCK_ACCENTS`): up to four colours on a panel; inside it, any element
with `data-accent="1".."4"` (a control, and the value it changes on screen, `.accent-value`, `.accent-dot`) wears that
colour (`--accent`, and `--live` for maia-ui controls), so it is clear which control moves which value.

**BufferWave** (`src/components/Buffer.tsx`): a live mini waveform of a rolling look-back buffer, newest on the right,
the unfilled window empty, a peak meter beside it, and "sound off" when it is not listening. It reads `peaks()` on the
shared frame loop: 30 fps, 4 under Reduce Motion or Calm visuals, 2 in Performance mode (no glow), none when hidden.

**TrimView**: a stereo clip (L over R, two ClipViews) with start, loop and end markers and a fade handle; each marker is
a slider (drag, arrows, Shift for big steps, Home and End); start, loop, end, tune and gain read out at the top.

**Row padding** (the capture panel looked cramped): `.toggle-row` keeps 4 px on the switch side and its copy takes the
free space (descriptions up to 44ch); `Segmented showLabel` makes a labelled form row; Segmented scrolls inside a
narrow panel instead of pushing it wider; segmented rows join the shared form rhythm; `.glass-card.panel` may shrink
(`min-width: 0`) in a grid or flex cell.

Not checked: VoiceOver on the zone tabs and the markers; a real touch run on a phone.

## Pops: DockWindow opens with a pop and dissolves when closed (6 Dec 2026)

Every DockWindow pops open (from 0.85 with a little overshoot, `POP_MS` 180 ms, the spring origin at its dock corner)
and dissolves when closed with × or toggled off: the panel blurs and fades over `DISSOLVE_MS` (400 ms) while a
throwaway canvas over its last place breaks it into particles that drift up and blur, swept left to right
(`dissolveMotes`, at most 520, each fading in then out so nothing flashes). The particle colours come from DockDeck's
`dissolveColors` (CSS colours or `var(--x)`; default the ink colour). Show-all (H) and clean view just go, without the
dissolve. Folding to a strip settles in 140 ms; the idle fade is unchanged. Reduce Motion (the OS or maia-ui comfort)
and Performance mode: a plain fade in (160 ms) and out (200 ms), no particles, no blur (`calmMotion()`). Tests in
`tests/dock.test.tsx`; the gallery's DockDeck card shows it with the spectrum.

## LoopRing (6 Dec 2026)

A loop track you can see (`src/components/LoopRing.tsx`, `loop-ring.css`), built for a loop station: the loop's
waveform once round a ring, clockwise from the top (the loop's start), each column a short radial bar, with the
playhead as a dot and a fading tail. States: `empty`, `armed` (a dashed ring: waiting for the bar line), `recording`
(the record colour; with `progress()` an arc that grows to the length), `overdub` (a tinted ring), `playing`,
`stopped` and `muted` (dimmed). `reverse` runs it the other way; `variant="strip"` draws the same as a flat strip for
narrow panels and phones. Colours: `colour` (or `--lr-wave`, else `--live`), `--lr-rec` (else `--error`), `--lr-dub`
(else `--warn`), so each track can wear a spectrum colour. `onPress` makes the ring a toggle button (`pressed`, `title`), named for the ring and its state, with an optional `caption` under it (the track number and its state); without `onPress` a `caption` still sits under it. Reads `peaks()`, `position()` and `progress()` on the shared
frame loop: 30 fps while moving, 4 under Reduce Motion or Calm visuals (no tail), 2 in Performance mode (no glow, a
plain tick), none when stopped, empty, hidden or offscreen; bump `version` to redraw a still one. Tests in
`tests/loop-ring.test.tsx`; gallery card `gallery/loop-ring.tsx`.

Not checked: VoiceOver on a page of eight rings; a real touch run on a phone.

## Phones and tablets (6 Dec 2026)

On touch screens (`pointer: coarse`) PlayButton grows to 44 px, and every field (`.text-field input`, SearchField, NumberField, `.select-wrap select`, the combobox field
and the stepper) is 16 px, because iOS Safari zooms the whole page into a smaller field when it takes focus. Every height or
max-height in `100vh` has a `100dvh` line after it, so sheets, modals, the dock and the search deck fit the visible
screen while Safari's toolbar is showing; browsers without `dvh` keep the `vh` line. `tests/touch.test.ts` holds both.

## HoloQr (6 Dec 2026)

QR codes drawn as holograms: liquid modules, ringed finder eyes with a lit core, a slow iridescent sheen that leans with
the pointer or tilt, on a dark ground, with an optional centre mark (level H). `qrMatrix` takes `ecl` (L, M, Q, H).
`ShareLink` now shows a HoloQr (lit on dark) instead of the dark-on-light SVG; `qrSvg` stays for print and plain uses.
All in `src/qr.js` so the Quark shell's `/maia-qr.js` carries it. Still under Reduce Motion, Calm and Performance
mode. Decode-proven: `tests/qr-holo.test.tsx` and `bun run test:qr` (240 PNGs, jsQR and zbarimg). Docs: `docs/qr.md`.

## DockPanel header: the quiet row (7 Dec 2026)

The header from the design pass "pop-chrome", variant A (`src/components/Command.tsx`, `command.css`, `dock.css`).
The unicode marks (⇆ ⤢ ▾ ×) at 13 px became real icons: `DockSideIcon`, `ExpandIcon`, `RestoreIcon` (new in
`Icons.tsx`), `ChevronUpIcon` and `CloseIcon`, 15 px in 28 px targets (18 px in 44 px on touch, `pointer: coarse`).
Order: Move · Size · Fold | Close (a hairline before Close); folded, only Fold | Close. The controls (`.dock-ctl`)
rest at 55 % and light up when the pointer or focus reaches the header, always lit on touch. Each is named by a
`Tooltip` with its key (`Kbd`), opening away from the docked edge, and carries `aria-keyshortcuts`; while focus is on
the header, M moves, F sizes, C folds and Esc closes (the body keeps every key). One inner edge, `--dock-pad` (14 px),
for the header, the folded strip and the body; the strip is the body's type (12 px), not 10 px mono. Tokens:
`--dock-pad`, `--dock-hit`, `--dock-icon` on `.dock-panel`.

Fully collapsed (every panel hidden, `data-hidden` on the deck) the peek bubble gets a still, soft glow in the app's
hue: the app sets `--dock-glow` and `--dock-glow-2` (maia-ui sets none, so without them the bubble is unchanged);
dimmed in Performance mode, and still everywhere, so Reduce Motion needs nothing more. Tests in
`tests/command.test.tsx`; the gallery's DockDeck card sets a glow from the spectrum.

## Pops leave room for the page; one name per pop; TextField control labels (7 Dec 2026)

**Room for the pops.** DockDeck now measures its docked zones and writes `--dock-reserve` (how far the bottom,
bottom-left and bottom-right zones reach up from the bottom of the view) and `--dock-reserve-right` (a right-edge
zone's width) on `<html>`, live through a ResizeObserver; both are 0 while every panel is hidden or in clean view. A
page uses them as padding on its scroll container, e.g. `padding-bottom: max(96px, calc(var(--dock-reserve, 0px) + 16px))`,
so the end of the page scrolls clear of the pops. The maths is `dockReserve(zones, vw, vh)` (pure, tested). A faded
(idle) deck no longer catches clicks: its zones get `pointer-events: none` until the pointer comes near or the peek
button wakes them.

**One name per pop.** In a zone shown as tabs the selected tab sits right beside the front panel, so the panel's
header drops its title (`DockPanel titleHidden`: the name stays for screen readers, the fold target and the quiet-row
controls stay). Pop chrome pick A (quiet row) otherwise unchanged.

**TextField `labelStyle="control"`**: the label of a Stepper, Select or Slider (sentence case, `--control-label`, no
top margin), for a text field in a row of those controls. Default stays the small upper-case label.
Tests: `tests/dock.test.tsx`, `tests/text-field.test.tsx`; gallery: the Sheet card's Fields section.


## Collapsible: remembering

`<Collapsible title="Still Running" storageKey="fp-running">` remembers open or closed on this machine (localStorage `maia:collapsible:fp-running`, `1` or `0`). The saved choice beats `defaultOpen`; with nothing saved it follows `defaultOpen` (closed unless set). Plain code: `collapsibleRemembered(key)`, `rememberCollapsible(key, open)`.
