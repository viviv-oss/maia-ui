# ScaleKeys

A small playable keyboard that marks a scale on its keys. Every key is a button with its name and marks read out
("A3, tonic, chord tone, held"). Played with mouse, touch (drag across keys to glide) or, once a key has focus, Enter
or Space. The app owns the notes: it says what is held, and hears every press through `onDown` and `onUp`.

```tsx
<ScaleKeys label="Jam keys" low={48} high={84} held={held} scale={[9, 11, 0, 2, 4, 5, 7]} tonic={9} chord={[9, 0, 4]}
  onDown={(note, velocity) => play(note, velocity)} onUp={(note) => release(note)} />
```

- `low`, `high`: the MIDI notes shown. Black keys sit over the gap between their white neighbours.
- `held`: notes sounding now (from MIDI, computer keys or the pointer; the app merges them). Held keys light up.
- `scale`: pitch classes (0..11) tinted on the keys; `tonic` gets a ring under its keys; `chord` dots its tones.
- `names`: `'c'` names every C (default), `'scale'` every white key in the scale, `'none'`.
- `dimOutside`: keys outside the scale go darker (still playable).
- **Accessibility:** a labelled group (`label`), each key a button with `aria-pressed` while held. One key per octave
  (each C) is in the tab order. A key released by blur (focus leaving) sends its `onUp`.
- **Colours:** apps set `--sk-held`, `--sk-scale`, `--sk-tonic`, `--sk-chord` (default: maia-ui's live, accent,
  accent-2 and ink), and `--sk-white`, `--sk-white-out`, `--sk-black`, `--sk-height`. Brand colours stay in the app.
- **Size:** white keys are at least `--sk-min` wide: 44px on touch screens, 22px with a mouse. A wider range than the
  box scrolls sideways.
- **Motion:** a 60 ms tint on press, dropped under Reduce Motion (system or the comfort menu) and Performance mode.
  Higher contrast outlines the scale keys. Dark only.
- Helpers: `scaleKeyLayout(low, high)`, `whiteCount`, `keyName(60) === 'C4'`, `keyLabel`, `pcOf`.

Made 6 Dec 2026. First draft of this page by qwen3:8b on Nova (Ollama), edited by Claude Code.
