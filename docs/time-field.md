<!-- TimeField is new in maia-ui (15 Dec 2026): a segmented time of day, HH : MM, on a 12 or 24 hour face. -->
# TimeField

**TimeField** is a time of day as two small typed parts, hour and minute, with an AM/PM switch on a 12-hour face. It
looks the same in every browser (unlike `<input type="time">`), and `onChange` never gets a half-typed or out-of-range
time. A hairline capsule the height of the other controls, mono digits, and a thin holo spectrum edge along the bottom
while it has focus.

```tsx
const [at, setAt] = useState('19:30');
<TimeField label="Starts" value={at} onChange={setAt} />              // face follows the locale
<TimeField label="Alarm" value={at} onChange={setAt} hours="24" showLabel />
<TimeField label="Ends" value="" onChange={setEnd} hours="12" />     // no time yet: blanks
```

- `label`: names the group for screen readers; with `showLabel` it is drawn above, like the other form rows.
- `value`: always 24-hour `"HH:MM"`, or `""` for no time yet, whatever face is shown. `onChange` gets the same.
- `hours`: `'system'` (default) follows the locale's hour cycle (`locale`, default the browser's); `'12'` shows 1..12
  and an AM/PM switch; `'24'` shows 00..23.
- `disabled`, `id` (goes on the hour part, so an outside `<label htmlFor>` can point at it).

**Typing**
- The first digit typed into a part replaces what it shows, wherever the caret is. Two digits commit a part and move on; one digit that can't start a valid pair ("7" for hours, "6" for minutes)
  commits at once. One digit otherwise waits, then commits on Enter, blur or `:`.
- Too-large values clamp ("75" minutes is 59). Non-digits are dropped; leaving a part empty keeps the old value.
- Up and Down step and wrap (23 up is 00; on a 12 face, 12 PM up is 1 PM and AM/PM stays). From no time, Up starts at
  the low end and Down at the high end.
- `:` or Right at the end moves on (minute to AM/PM); Backspace on an empty minute or Left at its start goes back.
- On the AM/PM switch: click, Space, Enter, Up or Down switch it; Left or Backspace go back to the minute.

**Helpers** (pure, tested): `parseTime`, `formatTime`, `timeFace`, `to12Hour`, `from12Hour`, `timeHourRange`,
`wrapTimePart`, `commitTimePart`, `typeTimePart`, `timePartKey`, `shownHour`, `setTimeHour`, `setTimeMinute`,
`stepTimeHour`, `stepTimeMinute`, `toggleTimeHalf`.

**Accessibility**
- A `role="group"` named by `label`, holding two `role="spinbutton"` parts named Hour and Minute, each with
  `aria-valuemin`, `aria-valuemax` and `aria-valuenow` (left out while empty). On a 12-hour face the hour also has
  `aria-valuetext` with AM or PM ("7 PM"). The colon is `aria-hidden`.
- The AM/PM switch is a real button whose name says what it is and what pressing does ("PM, press to switch").
- Focus shows twice: a hairline round the part being typed, and the spectrum edge on the field. The switch gets a 2px
  `--focus` ring. Never colour alone: the edge sits beside a stronger border.
- Touch screens: the field grows to 44 px, and each part and the switch to at least 32 px. Reduced motion and Calm:
  nothing fades. Higher contrast: stronger hairlines and a `--focus` border on the part being typed. Forced colours:
  the system ones, with Highlight on the part being typed.

**Tokens:** `--time-field-edge` (the focus edge, a gradient; default `--accent` to `--accent-2`). Everything else
reads the shared tokens: `--control-height`, `--control-text`, `--control-value`, `--control-label`, `--hairline*`,
`--ink*`, `--radius-pill`, `--radius-row`, `--ease`, `--mono`, `--selection`, `--focus`. Dark only.
