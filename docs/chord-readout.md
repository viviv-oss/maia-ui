# ChordReadout and KeyConfidence

**ChordReadout** names what is being played, big and clear: a chord symbol ("Dm", "C/E", "B♭m7♭5"), a single note,
or an interval's two notes. Under it sit the notes, a short line on what it is ("minor triad", "perfect fifth"), and
whether it fits a key. Other likely names go in small print. The app does the music theory; this only shows it.

```tsx
<ChordReadout chord="Dm" notes={['D', 'F', 'A']} detail="minor triad" fit="in" also={['F6/D']} />
<KeyConfidence label="You're in" name="D minor" confidence={0.8} />
```

- `chord`: the name. Sharps and flats written `#` and `b` show as ♯ and ♭ (`musicText`). Empty shows `empty`
  ("Play something").
- `notes`, `detail`, `also`: the line under the name and the small print.
- `fit`: `'in'`, `'partly'` or `'out'`, worded "in key", "partly outside", "outside the key", or your `fitLabel`
  ("outside A minor").
- `size`: `'lg'` (default, for a pop or panel) or `'md'` (a strip).

**KeyConfidence** is a key name with a three-step meter: a guess (the name in italics), likely, clear.
`confidence` is 0..1 (`confidenceStep` turns it into 0 to 3); `words` renames the steps.

- **Accessibility:** both are `role="status"` with `aria-live="polite"`, and one `aria-label` carries the whole line
  ("Dm, D F A, minor triad, in key"; "You're in D minor, clear"), so a screen reader hears one sentence per change.
  The meter never relies on colour alone: the bars differ in height and the word is written.
- **Colours:** `--cr-name`, `--cr-dim`, `--cr-in` (default `--live`), `--cr-partly` (`--warn`), `--cr-out`
  (`--error`), `--cr-size`; the meter's `--kc-on` (`--accent`) and `--kc-off`. Higher contrast outlines the bars;
  forced colours draw them in CanvasText. Dark only. No motion.
- Pair it with `ScaleKeys` for the keys held.

Made 7 Dec 2026 for a chord-watch panel, by Claude Code.
