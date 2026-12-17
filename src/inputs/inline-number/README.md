# InlineNumber

Made 15 Dec 2026 for editing a band in place: a number that sits in a line of text ("1.2 kHz  +3.5 dB  Q 0.71") and that
you scrub, step or type, with no box around it until you type.

```tsx
<InlineNumber label="Frequency" value={freq} min={20} max={20000} step={1} scale="log" format={formatHz} onChange={setFreq} />
<InlineNumber label="Gain" value={gain} min={-18} max={18} step={0.1} unit="dB" defaultValue={0} onChange={setGain} />
<InlineNumber label="Q" value={q} min={0.1} max={18} step={0.01} scale="log" showLabel onChange={setQ} />
```

- **Drag** left, right, up or down to scrub (right and up raise). `pixels` (default 240) is the drag for the whole range;
  Shift makes it ten times finer. A press that moves under 3 px is not a drag.
- **`scale="log"`** for frequency, time and Q: every octave takes the same drag and the same key step. Needs `min > 0`.
- **Keys:** arrows step (log: a hundredth of the range), Shift+arrows and PageUp/PageDown a tenth, Home and End the ends.
  Delete or Backspace go back to `defaultValue`.
- **Typing:** Return, F2 or a double-click open a small field. Return or leaving it keeps the value, Escape drops it.
  `parse` reads the text; the default `parseInlineNumber` takes the first number, a comma decimal, and "k" for thousands
  ("1.2k", "1.2 kHz"). The value is always snapped to `step` and held inside the range.
- `format` decides the shown text (wins over `unit`); `showLabel` puts the name before it.
- `onGesture('start' | 'end')` brackets one drag or one typed edit (or one menu edit), for one undo step.
- `menu`: the right-click menu (ParamMenu, with a `ContextMenuHost` mounted): Reset to Default, Type a Value…, Copy Value and Paste Value, then these sections; `false` for none. Right-click, Ctrl-click, Shift+F10 or the context-menu key.
- **Accessibility:** `role="spinbutton"` named by `label` (or `accessibleName`, when the label shown needs context: a
  label of "Q" in a row for band 2 is named "Band 2 Q"), with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and the
  shown text as `aria-valuetext`; a description says how to drag, type and reset. The field is named by `label` too.
- **Touch:** at least 44 px tall under a finger (`pointer: coarse`).
- **Motion:** a 0.15 s colour change on hover, none under Reduce Motion.
- **Pieces (pure, tested):** `inlinePosition`, `inlineValue`, `inlineSnap`, `inlineKey`, `parseInlineNumber`.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--inline-number-hover`: default `color-mix(in srgb, var(--ink) 7%, transparent)`, the fill on hover and while dragged.
- `--inline-number-active`: default `var(--accent)`, the text colour while dragged.
