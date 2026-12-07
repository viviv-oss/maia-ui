# TransportButton

New in maia-ui, 7 Dec 2026 (made for ozo's global transport). One always-visible pill that stops and starts everything
an app is playing, shows how many sources that is, and has a Panic for a hard stop. The library draws it; the app owns
what "everything" means.

```tsx
<TransportButton state={state} count={n} getLevel={() => masterRms()} onToggle={stopOrStart} onPanic={panic}
  title="Local only: the stream output is a separate path." />
```

- **States:** `playing` (the press pauses everything, each source keeping its place), `stopped` (shown as Paused: the press plays what was playing, and a
  Panic button shows beside the pill) and `idle` (nothing playing, nothing held: dim, the press does nothing).
- **Words:** `transportWords(state, count)`: "3 playing", "Paused · 3 held", "Silent". `compact` keeps only the count.
- **Panic:** hold the pill for `panicHoldMs` (700), or press the Panic button. A long press does not also toggle.
- **Meter:** a 34 px bar fed by `getLevel()` (linear 0..1), read about 20 times a second only while playing, on screen
  and the tab visible, written to `--master-transport-level` without re-rendering. `transportMeter(level)` maps -60..0 dB to 0..1.
- **Accessibility:** a named group (`label`, "Master transport"); the main button's name says the action, the words and
  "Hold for Panic"; the words are a polite live region; 44 px targets on touch.
- **Silent:** it never starts audio itself; it only calls `onToggle` and `onPanic` from a press.
- Brand-neutral: colours come from the tokens (`--glass-strong`, `--hairline*`, `--accent`, `--warn`, `--danger`).

- **Stop:** pass `onStop` for a Stop square beside the pill (end and reset: a source starts from the top). Hidden while idle.
- **Volume and mute:** pass a `VolumePopover` as a child; give it `muted` and `onMute` for a Mute switch under the slider.
- **Locate sound:** `SoundLocatePopover` (docs/sound-locator.md) as a child too.
