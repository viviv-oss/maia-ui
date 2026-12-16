# HarmonicsEditor

Ported 15 Dec 2026 from ozo (`modules/synths/additive/SpectrumEditor.tsx` and `additive.css` @ ozo 02061b9), where the
additive synth draws its two spectra. The **ozo ports** folder in the gallery.

Two drawable harmonic spectra, A and B, on `BarDraw`: the side being edited is drawn, the other side sits behind it as
faint dashed bars. Bars past the partials count are dimmed (still editable). A row above holds the A/B switch, the
Sine, Saw, Square and Triangle shapes and a hint; when a partial that sounds would pass Nyquist on the top note, the
label (spoken and shown) says from which partial.

It is driven by props and knows nothing about any engine: the page keeps the two arrays and writes them back.

```tsx
<HarmonicsEditor a={a} b={b} side={side} onSideChange={setSide} count={partials} morph={morph}
  nyquistFrom={firstPastNyquist(topNoteHz, sampleRate)} onChange={(s, v) => engine.setSpectrum(s, v)} />
```

| Prop | | |
| --- | --- | --- |
| `a`, `b` | `readonly number[]` | One amplitude per partial, 0..1; index 0 is the fundamental. |
| `side` | `'a' \| 'b'` | Which one is being drawn; the other is the ghost. |
| `onSideChange` | `(side) => void` | The A/B switch. Without it the switch is hidden. |
| `onChange` | `(side, values) => void` | While drawing, keying or pressing a shape. Without it the bars are read-only and the shapes hidden. |
| `onCommit` | `(side, values) => void` | Once when a stroke, key press or shape ends (undo, saving). |
| `count` | `number?` | How many partials sound; bars from here on are dimmed. |
| `nyquistFrom` | `number?` | First partial index (0-based) past Nyquist on the top note. |
| `morph` | `number?` | 0..1, said in the hint ("Morph 30% toward B."). |
| `shapes` | `boolean?` | Show the four shape buttons. Default true. |
| `height` | `number?` | Bar height, default 150 px. |

Helpers: `HARMONIC_SHAPES` (Sine, Saw, Square, Triangle, each `(n) => number[]`), `firstPastNyquist(topHz, sampleRate)`,
`harmonicsLabel(side, length, count?, nyquistFrom?)`.

- Keyboard and names are BarDraw's: one tab stop, Left and Right between bars, Up and Down to set one; each bar is a
  slider named "Partial n".
- Nothing moves on its own, so there is no motion for Reduce Motion to stop.
- Tokens: the hint is `--ink-dim`; the Nyquist note is its own `--he-nyquist` (default `--warn`). The bars read BarDraw's
  tokens (`--bar-on` and the rest).
