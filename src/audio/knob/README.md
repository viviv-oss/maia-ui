# Knob

A small rotary knob for one parameter, built around its range and units. Use it in a tight row or grid of parameters;
`Param` draws one for you in dial mode.

```tsx
<Knob label="Cutoff" value={hz} min={20} max={20000} step={1} display={`${hz} Hz`} defaultValue={1000} onChange={setHz} />
<Knob label={`Style, ${style}`} value={v} min={0} max={100} display={`${v}%`} onChange={setV} onClick={nextStyle} look="hardware" layout="beside" />
```

- `label`, `value`, `min`, `max`, `display` (the value in words) and `onChange` are required. `step` defaults to 0.01.
- **Turning it:** drag up or right to raise, down or left to lower (`axis` sets `both`, the default, `vertical` or
  `horizontal`). The wheel and trackpad turn it too. Shift makes a drag or scroll ten times finer.
- **Keys:** the arrows step, Shift+arrows and Page Up and Down move a tenth, Home and End go to the ends.
- `defaultValue`: double-click, Delete or Backspace puts it back.
- `onClick`: a press without a drag (Return and Space too), e.g. to go to the next option. A drag never counts as one.
  With a `defaultValue` the press waits a beat, so a double-click (reset) never also counts as a press.
- `layout`: `stacked` (default, name and value under the knob) or `beside` (to its right, like DialField).
- `look`: `line` (default, the small hairline knob) or `hardware` (drawn as the Dial: raised face, glowing arc), `size`
  pixels across (default 44).
- `menu`: the right-click menu (ParamMenu, with a `ContextMenuHost` mounted): Reset to Default, Type a Value…, Copy Value and Paste Value, then these sections; `false` for none. Right-click, Ctrl-click, Shift+F10 or the context-menu key.
- `disabled` takes it out of the tab order. `effects={false}` turns off the effect layer while it turns.
- **Accessibility:** a `slider` named by `label`, with `aria-valuetext` set to `display`. With `onClick` or `defaultValue`
  it adds a description: "Press Return for the next option. Delete resets it." (`knobHint`, exported). The visible name and
  value are hidden from screen readers, so nothing is read twice.
- **Motion:** the line look's effect layer stays off under Reduce Motion, Calm and Performance mode. The hardware look
  follows the Dial: no easing while it is moved by hand, and none under Reduce Motion.
- Re-renders only when what it shows changes (`steady`), so a grid of knobs stays smooth while one turns.
- Tokens: `--ink`, `--ink-dim`, `--ink-faint`, `--mono`, `--focus-ring-outline`, `--focus-ring`. The hardware look reads
  the Dial's tokens too (`--dial-accent`, `--dial-arc-1` to `--dial-arc-3`, `--dial-tip`, `--dial-ring`; see the Dial).

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--knob-track`: default `rgba(255, 255, 255, 0.1)`.
