# MacroRange

Added 17 Dec 2026 for ozo's **deked**, the Viviv FX Rack, whose 8 macros each move any control of any effect in its chain
(design pass `ozo-rack-page`, variant A Rail). New in maia-ui. The **ozo ports** folder in the gallery.

A macro's mapping onto one control: the range the macro moves the control through, drawn under the control in the
macro's colour. From is a tick, To is a small wedge pointing the way the control moves (up, or down when To is below
From, which inverts it), and a dot shows where the control sits now. Drag on it and the nearer end follows; focus an end
and use the arrows (Shift for bigger steps, Home and End for the ends).

```tsx
<MacroRange label="Drive to Low Drive" from={map.from} to={map.to} value={now} color={macroHue(3)}
  onChange={({ from, to }) => send({ type: 'range', macro: 3, slot, key, from, to })} />
```

The maths is exported too, so a page and its plugin agree on what a macro does:

- `macroCurve(curve, x)`: a macro position shaped by `'linear' | 'easeIn' | 'easeOut' | 's'`, 0..1 in and out.
- `macroMap(from, to, curve, macro)`: where the macro puts the control, 0..1 of the control's range.
- `macroSpan(from, to)` and `macroNearestEnd(x, from, to)`.
- `MACRO_CURVES`: the curves with their labels (Title Case), for a Segmented.

## Props

- `label`: the spoken name; each end is a `slider` called "<label>: From" and "<label>: To".
- `from`, `to`: 0..1 of the control's range.
- `value`: where the control is now, 0..1 (omit to hide the dot).
- `color`: the macro's colour (default the accent).
- `onChange({ from, to })`: without it the range is read-only. `onCommit`: a drag or key run ended.
- `width`: px (default 56), or `'fill'`.
- `format(x)`: what assistive tech hears for an end (default a percentage).
- `className`, `style`.
