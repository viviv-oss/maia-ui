# RoutingMatrix, SendKnobRow and ChannelStrip

A mixer's routing: a grid of who feeds what, a strip's sends as knobs, and one channel strip. Built on Knob, Fader and
Meter.

## RoutingMatrix

Sources down the side, destinations across the top; each cell is the main output, a send or a sidechain key.

```tsx
<RoutingMatrix label="Routing" rows={sources} cols={destinations} cell={(r, c) => routes.get(r, c)}
  allowed={(r, c) => (loops(r, c) ? 'This would make a loop' : true)} onToggle={toggle} onMove={moveRoute}
  onFocusCell={(r, c) => setFocus([r, c])} />
```

- `rows` and `cols`: `{ id, label, group? }`; a `group` (Sources, Buses) starts a new block: a gap
  above its first row, a line under its first column head.
- `cell(row, col)`: `{ kind: 'out' | 'send' | 'key', level?, pre?, on? }` or `null`. An out is a dot, a send a ring
  filled to its `level` (another colour when `pre`), a key a diamond; `on: false` dims it.
- `allowed(row, col)`: `true`, or the reason it may not (a loop, a mismatch). An empty cell that is not allowed is
  disabled with the reason as its title; a routed one can still be cleared.
- `onToggle`: click, Return or Space on a cell. `onMove(row, from, to)`: a drag along a row moves a route to an
  allowed cell. `onFocusCell`: the cell in focus, so a strip's sends can follow it.
- **Keys:** one tab stop. Arrows move between cells, Home and End go to the ends of the row.
- **Accessibility:** a `grid` named `label` with column and row headers; each cell is a button with `aria-pressed`,
  named for its route ("Bass sends to Reverb pre-fader, 40%", "Bass to Drums: not routed"). Refused cells are
  `aria-disabled`.
- Colours: `--live` (sends, the drop target), `--info` (pre-fader sends), `--warn` (keys), `--ink-solid` (outs),
  `--hairline`, `--hairline-soft`, `--focus-ring-outline` and `--focus-ring`. `--cell` sets the cell size (26 px).
- `head`: `'down'` (the default: column names turned on their side, for many columns) or `'across'` (level, for a few
  short names, as a plugin's own sends: cavac's Echo, Verb, Out). `cellSize` and `labelWidth` (px) size the cells and
  the row names' column for a small grid. New 16 Dec 2026.

## SendKnobRow

A strip's sends: one knob each, with a Pre toggle under it.

```tsx
<SendKnobRow label="Bass sends" sends={sends} min={0} max={1} format={(v) => `${Math.round(v * 100)}%`}
  onChange={setSend} onPre={setPre} />
```

- `sends`: `{ id, label, value, pre, on? }`; `on: false` dims it. `min`, `max`, `step`, `defaultValue` and `format`
  go to each Knob.
- `onPre(id, pre)`: shows the Pre pill (pressed is pre-fader). Leave it out for no pill.
- `canPre: false` on a send hides its pill when the others have one (a feedback or a return has no pre-fader
  choice). New 16 Dec 2026.
- `empty`: what shows with no sends (default "No sends").
- **Accessibility:** a group named `label`; each knob is named for its send, each pill "send pre-fader".

## ChannelStrip

One mixer strip, top to bottom: name, inserts, sends, pan, meter beside the fader, mute and solo, output.

```tsx
<ChannelStrip name="Bass" kind="Channel" level={levels.bass} still={reduceMotion}
  fader={{ value: db, min: -60, max: 6, display: `${db} dB`, onChange: setDb }}
  pan={{ value: pan, onChange: setPan }} mute={{ on: muted, onChange: setMuted }} solo={{ on: solo, onChange: setSolo }}
  sends={<SendKnobRow label="Bass sends" sends={sends} min={0} max={1} format={pct} onChange={setSend} />} />
```

- `level`: linear RMS and peak, 0 to 1, or `null` before any signal.
- `fader`: the volume Fader's value, range, `display` text and `onChange`. `pan`, `mute` and `solo` are each optional;
  pan reads C, L40, R25.
- `icon` (a small glyph before the name), `kind` (a tag over it: Channel, Group, Aux, Master), `warning` (a line under
  the name, a device that failed).
- `inserts`, `sends`, `output`: slots for the app's own controls.
- `selected` marks it (a brighter edge); `onSelect` fires on a press or focus anywhere in the strip.
- **Reduce Motion:** pass `still` and the meter becomes a still reading in whole dB, not a moving bar.
- **Accessibility:** a section named "name strip"; the meter is named "name level" (a `meter`, -60 to 0, when still);
  the fader "name volume"; the buttons "Mute name" and "Solo name" with `aria-pressed`; the warning is a `status`.
- Colours: `--surface-section`, `--surface-section-border`, `--surface-section-radius`, `--hairline-hover`
  (selected), `--ink`, `--ink-dim`, `--ink-faint`, `--warn` for the
  warning, and `--engine` for the icon (else `--ink-dim`).
