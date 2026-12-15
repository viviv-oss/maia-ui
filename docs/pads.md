# NotePads, PadDock and IconSelect

Made 7 Dec 2026 for ozo's universal keyboard. (`PadGrid` in Perform is a different thing: a layout row of HoldPads.)

## NotePads

A grid of velocity-sensitive pads that play MIDI notes, 4 x 4 by default. The base note is the **bottom-left** pad and
notes count up along a row, then up the rows (like a drum controller): base 36 gives 36 to 39 on the bottom row, 48 to 51 on the top.

```tsx
<NotePads label="Pads" base={36} held={held} keys={PAD_KEYS_4X4} names={(n) => kit[n]}
  onDown={(note, velocity) => play(note, velocity)} onUp={(note) => release(note)} />
```

- `held`: notes sounding now. The app merges MIDI input, computer keys and the pointer, so a MIDI pad lights its pad.
- **Velocity:** a pen or touch screen that reports pressure uses it; a mouse uses where it lands on the pad (top soft,
  bottom hard, 0.3 to 1). Keys and Return are 0.8. `padVelocity(type, pressure, y)`.
- `keys`: an optional computer-key map in screen order, `PAD_KEYS_4X4` is `1234 / QWER / ASDF / ZXCV`. The keys show on
  the pads. While it is on, it owns those keys; the app should turn its own key handling for them off. Ignored while
  typing in a field.
- `names(note)`: a name per pad (a drum voice); the note name (Live style, 60 is C3, 36 is C1) shows under it.
- **Accessibility:** a labelled group; each pad is a button with `aria-pressed`, named "kick, C1, key Z". Return or Space plays it.
- **Motion:** a 60 ms press, dropped under Reduce Motion (system, comfort menu) and Performance mode.
- Colours: `--np-held`, `--np-bg`, `--np-edge`, `--np-min`.

## PadDock

Puts a panel of pads **above, below or right** of the main thing (the keyboard), draggable between the three, foldable to a slim handle.

```tsx
<PadDock position={dock} onPosition={setDock} collapsed={folded} onCollapsed={setFolded} tools={<Stepper .../>}
  pads={<NotePads .../>}>
  <Keyboard />
</PadDock>
```

- The header has a drag grip (drop on the highlighted dock; arrow keys move it too: up is above, down below, right right),
  the same choice as three radio buttons (Above, Below, Right), your `tools`, and Hide. Hidden, it is one slim "Pads" button.
- The app owns `position` and `collapsed` and remembers them (ozo uses its prefs per machine). `dockAt`, `isPadPosition` are exported.
- On a narrow screen (under 760 px) the right dock stacks under the main thing.

## IconSelect

A drop-down whose options carry an icon, a name and a one-line kind (Select is the same without icons; neither is a native select).

```tsx
<IconSelect label="Instrument" value={id} options={[{ value: 'three-osc', label: 'wawaw', kind: 'Subtractive synth', icon: <EngineIcon .../> }]}
  onChange={go} preview={(o) => <Big o={o} />} />
```

- Trigger: icon, name and kind of the chosen one, Click, or Up and Down on it, opens the list.
- `preview(option)`: optional, drawn at the foot of the open list for the option the pointer or arrow keys are on (a bigger icon, the longer text).
- List: a search box (type to filter by name, kind or value; names that start with the text first), Up, Down, Home, End,
  Return to pick, Escape to close and return to the trigger. A click outside closes it. A tick marks the chosen one.
- **Accessibility:** a button with `aria-haspopup="listbox"`, a search `combobox` with `aria-activedescendant`, a `listbox` of `option`s.
- `filterIconOptions(options, query)` is exported.

## TryBar and a Collapsible that closes itself

`TryBar` floats at the bottom centre while something is being tried (a theme chosen from a picker, not yet kept): the name, **Use This**
(`useLabel`), **Cancel** and a fold button that shrinks it to a chip, so the picker can close and the thing can be played.
`<TryBar trying={pending} label="Theme" onUse={keep} onCancel={drop} />`; nothing is drawn while `trying` is empty.

`Collapsible` gained `open` and `onOpenChange` (controlled) and `closeOnOutside` (a press outside closes it).

## Play surface and FullscreenStage

`.play-surface` (`PLAY_SURFACE`) goes on anything played with fingers: no text selection (`user-select` and `-webkit-user-select`),
no long-press callout (`-webkit-touch-callout`), no double-tap zoom or scroll start (`touch-action: none`), no tap flash. `ScaleKeys` and
`NotePads` carry it; an app's own keyboard adds the class.

`FullscreenStage` covers the screen with one surface: `<FullscreenStage active onExit controls={...}>keys</FullscreenStage>`. A small rail floats at the
top: **Controls** pops a panel down (presets, octave, volume, All notes off: whatever you pass), **Exit full screen** is the way back, Escape closes the
panel, then the stage. Safe areas respected; the page behind does not scroll. The app draws the inline version when `active` is false.

## Touch behaviour everywhere (touch.css)

On an iPad nothing played or dragged may start a text selection, a long-press callout or a double-tap zoom. `touch.css` turns selection and callouts off for
buttons, tabs, switches, radios, options, menu items, sliders, separators (drag handles), selects, labels and `.play-surface`; controls get
`touch-action: manipulation` (no double-tap zoom, scrolling still works) and sliders, handles, grips, knobs and resize bars get `touch-action: none`.
Real text stays selectable: text, search and number inputs, textareas, `contenteditable` and anything with `.selectable`. Every stylesheet rule that sets
`touch-action: none` also sets `user-select: none` (a test keeps it so). Zero specificity (`:where`), so a component may override.
