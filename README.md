<p align="center"><img src=".github/banner.png" alt="maia-ui: calm dark glass controls for React" width="100%"></p>

# maia-ui

In plain words: calm, dark glass controls for React (buttons, sliders, menus, dialogs and more), the design tokens behind them, and a gallery to try them in.

Maia's design library and its **source of truth** for look and feel. Tokens and React components taken from Merope (`~/sandbox/merope`, tag `snapshot/flow-engine`, commit `df1621e`): calm dark glass over a living background, soft hairlines, generous radii, one easing curve (`--ease`), quiet motion.

    bun run setup      # install locked dependencies
    bun run dev        # workbench (Playground: library + Compose): http://127.0.0.1:5351
    tools/check.sh     # types + tests

## The rule

Use maia-ui before writing UI in any Maia tool. If a component you need is missing, **build it here first**, in this style (tokens only, hairlines not fills, `--ease` for movement, small caps for section heads), add it to the gallery, then use it. Don't fork the look inside a project. Every file starts with a header naming its Merope source (or saying it is new here).

## What's in it

| File | What |
| --- | --- |
| `src/styles/tokens.css` | `--field`, `--ink*`, `--hairline*`, `--glass*`, `--radius-*`, `--ease`, `--font`, `--mono`, plus named values Merope repeats inline |
| `src/styles/reset.css` | Merope's reset and base; reduced-motion kill switch. Add `maia-fullbleed` to `<body>` for a no-scroll app |
| `src/styles/chrome.css` | field backdrop, brand, icon button, pills, primary button, status pill, transport, chips, search, equalizer |
| `src/styles/glass.css` | glass card, sheet (Merope's preferences panel), sections, toggle, slider, text field, notes, links |
| `src/styles/extras.css` | components built here: select, segmented, number field, keycap, choice list, collapsible, copy button, meter, scope frame |
| `src/styles/forms.css` | tabs, checkbox, radio group, range slider, stepper, progress bar and ring (glow and motes), badge, empty state, dropzone, table |
| `src/styles/overlays.css` | dialog, solid pill, popover menu and dropdown, tooltip, toasts, combobox |
| `src/styles/effects.css` | effect canvases and the effects toggle |
| `src/styles/lists.css` | thin dark scrollbars everywhere, ScrollArea's drawn bar and fades, PickList rows |
| `src/styles/diff.css` | DiffView: two texts side by side, line by line (removed tints the left, added the right, changed both) |
| `src/styles/scale.css` | the size scale: buttons sm/md/lg on one baseline, controls read `--control-*`, form rhythm (`--card-pad`, `--form-gap`, `--group-gap`, `--label-gap`, `--panel-gap`), the Sliders/Dials grid |

Components (`src/index.ts`):

- **From Merope:** all icons (Play, Pause, Previous, Next, ChevronUp, Close, Gear, Search, ArrowUpRight); `Toggle`, `Slider`; `IconButton`, `PillButton`, `PrimaryButton`, `TextButton`, `TextLink`, `PresetPill`; `GlassCard`, `Sheet`, `SheetSection`, `SectionHead`, `SectionHeading`, `Note`, `Help`, `CodeBlock`; `TextField`, `SearchField`, `Chip`, `ChipRow`; `Brand`, `Eyebrow`, `StatusPill`, `Equalizer`, `FieldBackdrop`; `PlayButton`, `Transport` (Merope's CSS, wrapped as components here).
- **New here:** icons Stop, Copy, Check, Shuffle, Plus, Volume; `Select`, `Segmented`, `NumberField`, `Keycap`, `ChoiceList` (mood or preset picker), `Collapsible`, `GroupLabel`, `CopyButton`, `Meter`, `LevelMeter` (audio level in dBFS with a peak tick), `ScopeFrame`.
- **ColorPicker:** a controlled six-digit hex picker with a saturation/brightness field, accessible sliders and a hex input.
- **Forms (new here):** `Tabs` + `TabPanel` (ARIA tablist, arrows, Home/End), `Checkbox`, `RadioGroup` (native inputs),
  `RangeSlider` (two thumbs), `Stepper`, `Progress` and `ProgressRing` (a soft glow and motes at the head; `glow={false}`
  turns it off; Reduce Motion keeps the glow, drops the motes), `Badge`, `EmptyState`, `Dropzone`, `Table`.
- **Overlays (new here):** `Dialog` and `ConfirmDialog` (focus trap, Escape, focus returns; portalled to `<body>`),
  `Menu` and `Dropdown` (arrows, Home/End, typeahead), `Tooltip`, `ToastStack` + `useToasts`, `Combobox` (searchable
  select, optional free text).
- **Parameters:** `Param` draws one value as a `Slider` or a `Knob` with the same props (label, value, min/max/step,
  `defaultValue` for double-click reset, `unit` or `format`). `ControlGrid` (`title`, `storageKey`, `display`,
  `columns` 2–4 or `'auto'` with `minColumn`) shows a Sliders / Dials switch and remembers it; `ParamDisplayProvider`
  sets the app default. Knobs turn on both axes (up or right raises; `axis` limits it), with the wheel, Shift for ten
  times finer, and the same keys as a Slider (arrows, Shift+arrows and Page Up/Down a tenth, Home/End).
- **Docking (new here):** `DockDeck` + `DockWindow`: many floating tool panels at once (dock to an edge or corner, or
  float; stacked or tabbed when they share a side; fold to a strip; idle fade with a one-move return; H shows or hides
  all, Shift+H clean view; layout per page and per machine). `dockDeck(key)` opens, folds and toggles from anywhere.
  DockPanel `accents` (`DOCK_ACCENTS`) colour-maps up to four controls to the values they change. Notes in docs/notes.md.
- **SidePanel (new here):** a resizable panel at the right edge (remembers open and width, writes `--side-reserve` so pages
  keep room, a BottomSheet on a phone) with `LauncherList` / `LauncherRow` for lists of tools. Notes in docs/side-panel.md.
- **Buffers (new here):** `BufferWave` (a live look-back waveform with a meter and a "sound off" state, calm under Reduce
  Motion, Calm visuals and Performance mode) and `TrimView` (stereo L/R, start, loop and end markers, a fade handle,
  tune and gain read out).
- **New 15 Dec 2026 (holo dock look):** `Calendar`, `WeekStrip` and `DatePicker` (a day or a range, marks and heat, a
  typed-day field in a glass popover); `TimeField` (segmented HH:MM, 12 or 24 hour); `StepSlider` (a slider over named
  stops); `Skeleton` (a calm loading placeholder); `Popover` (an anchored layer that flips and clamps); `ErrorBoundary`
  (a crash card that reloads once on a stale chunk); `FitText` (long strings that fit, revealed in place);
  `HScroll` (a strip with edge fades and arrows only where content is hidden); `Row` and `Field` (settings row and
  stacked form field); `SyncStatus` (a freshness dot that opens into "Synced 3m ago · Refresh"); `TreeNav` (an ARIA
  sidebar tree of folders, with arrow keys and typeahead). Notes in each `docs/*.md`.
- **Scrolling and lists (new here):** `ScrollArea` keeps native scrolling but hides the native bar and draws a thin
  one (fades in while scrolling or hovered, the thumb drags, the rail pages, edge fades show there is more; vertical,
  horizontal or both). `PickList` is a listbox of rows with a highlighted current row, arrows, Home/End and typeahead.
  Everything else that scrolls gets a thin dark bar from `lists.css`.
- **DiffView (new here):** two texts side by side for a review. `diffRows(a, b)` (`src/diff.ts`, plain data, fine on a server) gives
  rows of `same`, `changed`, `removed` and `added` with line numbers on each side; `DiffView` draws them as a labelled table, and
  `context={n}` folds long unchanged runs to a count. A page without React can draw the same markup with `diff.css`:
  `.diff-view > .diff-head + .diff-row[data-kind] > .diff-cell[data-side] > .diff-n + .diff-text`, and `.diff-fold` for a folded run.
- **PlayOrb (new here):** a large round play/pause button with a level ring, a status line, an idle hint and a slow
  pulse that the comfort settings still; skins go in its children. **AudioStatsCollector + AudioStatsReadout:** measured
  audio and page numbers from the visitor's browser (downloads, time to first sound, audio load, sample rate, latency,
  memory and more), Simple and Full, inline or as a corner overlay, with live status lines (Ready offline, Running on
  this device, Nothing uploaded) shown only when measured true. **OfflineBadge:** "Works offline" only when a service
  worker controls the page and every asset is cached ("Saving for offline… n/m" before). See `src/audio/play-orb/README.md`.
- **Collapsible** takes `meta` (badges or a count on the right of its header); the plain-text `title` stays the button's name and `meta` is its description.
- **Badge** takes `variant="outline"` (edge only) and `color` (any CSS colour or var()) for an app's own brand colour; maia-ui carries no brand colours.
- **Marks and cards:** `BrandMark` draws any logo file in the text colour (`size`, and `aspect` for a wordmark wider
  than it is tall). `GlassCard` takes `variant="panel"` for a padded block and an extra `className`.
- **Buttons:** `PrimaryButton`, `PillButton`, `IconButton`, `TextButton` and `LinkButton` share `size` sm/md/lg and one
  baseline; `PillButton` and `IconButton` take `pressed`, `PillButton` and `PrimaryButton` take `danger`. `StarIcon`.

- **GlyphMark (new here):** a tiny one-idea icon from shape data the app passes in (`parts` on a 48 grid), in three
  looks (`line`, `duo`, `hub`), with optical strokes and detail dropped below 24 px so it reads at 16 and 22 px. Only
  `hub` moves (its tick turns with `spin`), still under Reduce Motion. No colours of its own: `tint` and `ink` are the
  app's. `TrackHeader` takes an `icon`. See `docs/glyph.md`.

- **HoloQr (new here):** a QR code drawn as a hologram: rounded "liquid" modules, ringed finder eyes with a lit core,
  a slow iridescent sheen that drifts and leans with the pointer or the phone's tilt, on a dark ground, with an
  optional centre mark (the code switches to error correction H). Still under Reduce Motion. Colours are the app's
  (`--qr-ground`, `--qr-sheen-1` to `--qr-sheen-4`, `--qr-core`), a neutral pearl otherwise. `ShareLink` uses it;
  plain pages call `mountHoloQr` from `maia-ui/qr`. Every look is decode-tested (`bun run test:qr`). See `docs/qr.md`.

- **OrbitField and OrbitTray (new here):** a top-down well (or several side by side) in one canvas: rings, gates on
  each ring as spokes, a hole or wormhole at the centre, a purple funnel ground, bodies with motion trails and gates
  that flash when the host says one was crossed. Drop bodies from an `OrbitTray` by dragging (the drag's last motion is
  a flick for speed) or by arming a token and pressing-and-flicking in the field (touch); `drawGates` + `onGate` for
  drawing gates. Pure helpers: `fieldLayout`, `fieldPolar`, `fieldPoint`, `flickSpeed`, `ringIndexAt`, `snapAngle`,
  `orbitFieldMode`, `spectrumAt`. 30 fps cap on the shared ticker; Performance and Reduce Motion: plain dots at 6 fps.
  See `docs/orbit-field.md`.

- **LiveInputBadge (new here):** the privacy light while a mic, line, tab or system sound is live: what is live, where
  the sound goes ("In memory only. Nothing leaves this device."), a Stop per input; red for the outside world, still
  under Reduce Motion, a polite live region. Pure helpers `liveInputSummary`, `liveIsPrivate`. See `src/audio/live-input/README.md`.

- **MidiStatusChip (new here):** the top-of-page MIDI pill for anything playable: "MIDI: KeyStep · ch 1" with a dot
  that lights per note, or "Turn on MIDI" / "Connect a MIDI keyboard"; a button to the app's MIDI settings. Pure
  helpers `midiChipLabel`, `midiChannelLabel`. See `src/audio/midi-status/README.md`.

- **BeatPhase (new here):** a deck's tempo and beat at a glance: the BPM, a cell per beat of the bar (the downbeat
  marked) and a centre-zero needle for how far behind or ahead of the synced deck, with an optional Master tag. No
  animation of its own. Pure helpers `bpmLabel`, `beatOffsetLabel`, `beatOf`. See `src/audio/beat-phase/README.md`.

- **OnAirDot and StationCard (new here):** a station list: the on-air light (live red, synced green, off grey; still
  under Reduce Motion and Performance mode), and a card with the station's title, what it plays, what is on now, a loop
  bar and Tune in (a link or a button; `current` says Listening). StationTile and StationGrid: one tap target per
  station (glyph, name, line, what is on now) in a 2, 3 or 4 column grid. See `docs/station.md`.
- **Pieces ozo and Starfield share (new here, 8 Dec 2026):** PageFrame, useLoad and useClock, confirm / promptText /
  ConfirmHost, toast / ToastHost, JobLog (OutputLog on a job stream), LineGlyph (named line glyphs), StationGlyph and its
  styles, SummaryCard, StatusDot and toneFor, formatters (timeAgo, duration, dates, percent, plural), matchesAllWords, the
  viviv spectrum (JS and `--viviv-*` tokens) and page-side tailnet links. See `docs/shared-pieces.md`.

- **Plugin header pieces (new here, 16 Dec 2026):** `PresetBar` (◀ name ▶, star, Save, ⋯, an edited dot),
  `PresetBrowser` (sources, categories, search; ↑↓ try, Return keep, Escape back) and its UI-free `presetModel`,
  `AbSlots` (A/B… up to 8, level-match readout) and `BypassButton` (lit amber when on); icons `PowerIcon`,
  `ChevronLeftIcon`, `ChevronRightIcon`. See their READMEs under `src/audio/`.

Every control grows to a 44 px target on touch screens (`pointer: coarse`).

## Effects

Optional engine light on the XY pad (a live field and a thumb trail), Progress and ProgressRing, Slider and Knob fills.
maia-ui depends on no engine: an app registers one with `<EffectsProvider engine={...}>` (an `EffectsEngine`:
`attach(host, { kind, level, color })` returning `{ update(state), detach() }`, called only while the control is on
screen; share one rendering context across layers). `createMoteEngine()` is the small built-in 2D engine (one
animation loop for every layer, a fresh canvas per attach, idle when nothing moves). With no provider the controls keep
their CSS look, Progress motes included.

Three switches: the saved preference `setEffectsLevel('off' | 'subtle' | 'full')` (localStorage `maia-ui.effects`,
default subtle; `EffectsToggle` is the control for a settings page), a per-control `effects={false}`, and Reduce Motion,
which always turns them off. `EffectsProvider level=` pins a level for one subtree.

## Tokens an app can raise

Type: `--text-xs` … `--text-xl`. Controls: `--control-label`, `--control-value`, `--control-text`, `--control-height`.
Space: `--space-1` … `--space-7`, and the form rhythm above. Status hues: `--info`, `--warn`, `--error` (with `--live`).
Set them once on `:root` to give every control more room.

## Use it from another project

    "dependencies": { "maia-ui": "link:../maia-ui" }

```tsx
import 'maia-ui/styles.css';
import { Sheet, SheetSection, Slider } from 'maia-ui';
```

The package ships TypeScript source; the app's Vite compiles it. Because maia-ui has its own dev copy of React, the app needs:

- `vite.config.ts`: `resolve: { dedupe: ['react', 'react-dom'] }` and `server.fs.allow: ['.', '../maia-ui']`
- `tsconfig.json`: `"paths": { "react": ["./node_modules/@types/react"], "react/*": ["./node_modules/@types/react/*"] }`

Apps that only need `ColorPicker` can import `maia-ui/color-picker.css` instead of the full stylesheet; its token fallbacks
allow it to be used without the global reset.

`~/sandbox/flow-lab` is the first consumer.

## Dependencies

React and React DOM (peer dependencies; the dialog and toasts portal to `<body>`). Everything else is dev tooling for the gallery and checks.

## Licence

Elastic License 2.0. Full text in [LICENSE](LICENSE) (SPDX `Elastic-2.0`).
On 1 January 2035 this software automatically converts to the Apache License 2.0.

Until that date the Elastic License 2.0 terms apply, including that you may not provide this software to third parties as a hosted or managed service that gives users access to a substantial set of its features.

## Credits

React and React DOM, as peer dependencies. Vite, TypeScript and Bun for the gallery and checks.
[jsQR](https://github.com/cozmo/jsQR) (Apache-2.0, a dev dependency) and [ZBar](https://github.com/mchehab/zbar)'s
`zbarimg` (LGPL-2.1, used if installed, never bundled) decode the QR codes in the tests. The look started from Merope, as each file's header says.
