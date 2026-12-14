# Dial and DialField

New in maia-ui, 14 Dec 2026. A round, hardware-like dial: a glowing arc, a raised face, and a tick that goes round it.
Brought in from the owner's own dial component.

```tsx
<DialField label="Contrast" value={v} defaultValue={90} onChange={setV} show={`${v}%`} />
<Dial label={`Drive, ${wave}`} value={v} defaultValue={40} onChange={setV} onClick={nextWave} size={76}>{wave}</Dial>
```

- 0 to 100 in ones unless `min`, `max` and `step` say otherwise.
- Drag up or down (Shift: ten times finer), scroll, or use the arrow keys, Page Up and Down, Home and End.
- `defaultValue`: double-click, Delete or Backspace puts it back.
- `onClick`: a press without a drag (Return and Space too), to go to the next option. A drag never counts as one.
- `DialField` has the name and the value in words (`show`) beside the dial. Keep one size in a row.
- `--dial-accent` colours a dial, or a group of them.
- Use it for the few settings that matter most. For a tight grid of parameters use `Param`, which draws a Knob or a Slider.

# SettingsShell, large

`size="large"` takes most of the window, `entrance="sprout"` grows it out of the middle, and `seeThrough` makes it go
faint while a slider or dial in it is dragged, so the thing being changed shows behind it. On a phone the categories are
a block of buttons above the pane, so all of them show. Tab stays inside and focus goes back where it was.
