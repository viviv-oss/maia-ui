# PianoRoll

A clip's notes on a pitch-by-time grid, with a velocity lane under it. The app owns the notes; every edit comes back
through `onChange`.

```tsx
<PianoRoll label="Bass clip" notes={notes} length={16} unitWidth={48} draw={draw} scale={[11, 1, 2, 4, 6, 7, 10]}
  playhead={pos} onChange={setNotes} />
```

- **Select mode:** click a note to select it, drag to move (snapped), drag its right edge to resize, double-click
  empty space to add a note. Drag in the velocity lane to set a note's velocity.
- **Draw mode** (`draw`): click or drag on empty space to draw a note, click a note to remove it.
- **Keys:** every note is a button. Arrows move it (Shift+Up/Down an octave), Shift+Left/Right resize it,
  Alt+Up/Down change its velocity, Delete or Backspace removes it.
- `range` fixes the pitches shown (default: the notes with room round them, two octaves at least). `scale` tints the
  rows of a key. `beat` and `bar` set the grid lines (units). `snap` defaults to 0.25.
- Helpers: `rollRange`, `rollKey` (the keys as a pure function), `addNoteAt`, `noteName`.
- Dark only, like the rest of maia-ui; no motion beyond a hover tint, dropped under Reduce Motion.
