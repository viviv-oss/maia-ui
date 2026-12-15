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
- Screen readers hear the value in words (`display`, or `show` on a DialField), never a bare 0 to 100, and, when it has
  them, "Press Return for the next option. Delete resets it." The focus ring is the 2 px `--focus` outline.

# Knob, with the Dial's ways

Since 14 Dec 2026 `Knob` (and `Param` in dial mode) does everything the Dial does, so a grid of parameters gets it too:

```tsx
<Param label="Zoom" value={z} min={0.5} max={3} step={0.05} unit="×" defaultValue={1} onChange={setZ}
  variant="dial" look="hardware" layout="beside" />
<Knob label={`Style, ${style}`} value={v} min={0} max={100} display={`${v}%`} onChange={setV} onClick={nextStyle} />
```

- `onClick`: a press without a drag (Return and Space too) goes to the next option. With a `defaultValue` it waits a beat,
  so a double-click (reset) never also counts as a press.
- `defaultValue`: double-click, Delete or Backspace puts it back.
- Drag, scroll or arrow keys turn it; Shift makes a drag or scroll ten times finer and an arrow key a tenth of the range.
- `layout="beside"`: the name and value to the right, like DialField. Default `stacked` (under the knob), as before.
- `look="hardware"`: drawn as the Dial (raised face, glowing arc, `--dial-accent`), `size` pixels across (default 44).
  Default `line`, the small hairline knob, as before. Existing Knob and Param uses are unchanged.

Credit: the Dial, its press-to-switch and its reset come from the owner's own dial component, brought into maia-ui.

# SettingsShell, large

`size="large"` takes most of the window, `entrance="sprout"` grows it out of the middle, and `seeThrough` makes it go
faint while a slider or dial in it is dragged, so the thing being changed shows behind it. On a phone the categories are
a block of buttons above the pane, so all of them show. Tab stays inside and focus goes back where it was.

## A brand's dial

The Dial is plain by default (one accent). A brand restyles it through tokens only, set on `:root` or a panel:

| Variable | Default | What |
|---|---|---|
| `--dial-arc-1`, `--dial-arc-2`, `--dial-arc-3` | `--dial-accent`, then `--accent` | colours along the value arc, as a gradient |
| `--dial-tip` | `--ink` | the indicator tick |
| `--dial-tip-glow` | none | a `box-shadow` round the tick |
| `--dial-ring` | none | a ring round the dial, shown on hover, keyboard focus or drag |
| `--dial-ring-width` | `1.5px` | the ring's thickness |

The hardware Knob (`look="hardware"`) reads the same tokens. The gallery's Dial card shows the plain dial and an example brand.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--dial-face`: default `radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.04)), var(--field)`.
- `--dial-face-shadow`: default `inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 14px rgba(0, 0, 0, 0.3)`.
