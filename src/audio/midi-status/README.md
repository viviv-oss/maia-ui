# MidiStatusChip

New in maia-ui, 7 Dec 2026 (made for ozo's synth pages). A small pill for the top of any page you can play with a MIDI
keyboard, so people can see at a glance that MIDI works here and what it hears.

```tsx
<MidiStatusChip state="on" device="Arturia KeyStep" channel={1} active={noteJustNow} onClick={openMidiSettings} />
```

- States and their line (`midiChipLabel`):
  - `on`: "MIDI: Arturia KeyStep · ch 1" (`channel` is 1 to 16 or `'omni'`; `midiChannelLabel`).
  - `none`: "Connect a MIDI keyboard" (on, but nothing plugged in).
  - `off`: "Turn on MIDI", in an `--info` outline so it is easy to spot.
  - `asking`, `denied` (`--warn`), `unsupported`.
- `active`: true for a moment after each note; the dot lights bright `--live`. Only while `on`.
- With `onClick` it is a button (`aria-haspopup="dialog"`, named "… MIDI settings") that should open the app's MIDI
  settings. Without, it is a `role="status"` line.
- `label` replaces the line. Long device names end in an ellipsis on narrow screens.
- Reduce Motion (the media query or `html[data-motion="reduce"]`) drops the glow fade. 44 px tall on touch screens.
- Brand-neutral: no app words. Keep the settings themselves in the app.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--midi-chip-fill`: default `rgba(255, 255, 255, 0.04)`.
