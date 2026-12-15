# Calendar

**Calendar** is new in maia-ui (15 Dec 2026). A month grid for picking a day or a range, with marks (dots and count
badges) and heat (days shaded by their count), a month and year jump and full keyboard support. **WeekStrip** is one
week in a row; **DatePicker** is a select-like field that opens a Calendar in a glass popover. In the holo dock style:
hairlines rather than fills, the spectrum edge on the chosen day, a range's ends and the focus ring, calm motion.

```tsx
<Calendar value={day} onChange={setDay} />
<Calendar range={range} onRangeChange={setRange} marks={marks} heat />
<WeekStrip value={day} onChange={setDay} size="sm" fill />
<DatePicker value={due} onChange={setDue} clearable aria-label="Due date" />
```

Days are local `'YYYY-MM-DD'` strings throughout. The maths runs at UTC noon, so a daylight saving change never shifts
a day; it is plain data in `calendarDates` (`addDays`, `addMonths`, `startOfWeek`, `monthGrid`, `isoWeek`, `isKey`,
`localKey`, `fmt`, `localeWeekStart` and the rest), safe on a server.

**Calendar props**
- `value`, `onChange`: the chosen day.
- `range`, `onRangeChange`: range mode. The first pick sets `from`, the second `to` (a day before the start swaps
  them), a third starts again (`calendarRangePick`).
- `month`, `onMonthChange`: the month shown (any day inside it); left to the calendar when omitted.
- `marks`: `{ [day]: { count?, tone?, label? } }`. A count draws a badge (99+ past 99), no count a dot. `tone` is
  `'accent'` (default), `'live'`, `'info'`, `'warn'` or `'error'`. `label` joins the day's name and shows on hover.
- `heat`: shade each day by its share of the busiest count (`calendarHeat`, `calendarHeatShade`: 10% to 50%).
- `renderDay(day)`: draw a day's own content in place of its mark (a large calendar with chips).
- `min`, `max`: days outside are disabled; the keyboard cursor, the month buttons, the jump and Today keep inside.
- `weekStart`: 0 Sunday, 1 Monday, 6 Saturday. The locale's by default (Monday where the engine can't tell).
- `locale`: names and labels; the runtime's by default. `today`: pass it so a server render and tests agree.
- `size`: `'sm'`, `'md'` (default) or `'lg'` (wide cells, content top-left). `fill`: stretch to the container.
- `showWeekNumbers`: an ISO week number at the start of each row.
- `onDayHover(day | null)`, `onFocusDay(day)`: for a host that mirrors the cursor.

**WeekStrip** takes the same props (not `month` or week numbers), plus `week` and `onWeekChange(firstDay)`. Arrowing
past either end turns to the next or previous week. With `min` and `max`, the week buttons and Today turn off when
they would leave the range.

**DatePicker** takes `value` (`''` for none), `onChange`, `min`, `max`, `weekStart`, `locale`, `marks`, `heat`,
`placeholder`, `clearable`, `size` (`'sm'` or `'md'`), `width`, `disabled`, `aria-label`, and `defaultOpen`. The
popover is drawn into `<body>` (or a twin shadow root, as PanelPortal does) and placed by `placePanel`, below the field
or above it when there is no room. Typing a YYYY-MM-DD day and Return commits it, kept inside min and max
(`datePickerParse`); anything else is not a day and changes nothing.

**Keyboard**
- In the grid: arrows move a day or a week (across months and years), Page Up/Down a month, Shift+Page Up/Down a
  year, Home/End the start and end of the week, Return or Space picks. Moving alone never picks (`calendarMove`).
- The title opens the month and year jump; months outside min and max are greyed out (`calendarMonthOff`).
- DatePicker field: a click, focus, ArrowDown/ArrowUp or Return opens it; focus moves onto the chosen day (or
  today). Escape (in the field or the grid) closes it and focus comes back to the field without opening it again;
  Tab, focus leaving the popover and a press outside close it (`datePickerKey`). The clear button works by click or
  keyboard and hands focus back to the field.
- One tab stop always: the cursor, or the first day that can be picked when the cursor is off the page or out of range.

**Accessibility**
- `role="grid"` with column headers named in full ("Tuesday"), rows, and one tab stop (roving tabindex). Every day is
  named in full with its mark ("Wednesday, December 2, 2026, Review due"), `aria-selected` for the chosen days and
  `aria-current="date"` for today. Week numbers are row headers ("Week 49").
- The title is `aria-live="polite"`, so turning the page is announced. The field is a `combobox` with
  `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls` pointing at the popover (`role="dialog"`, "Choose a
  date").
- **Never colour alone:** today has a small tick under its number and a stronger hairline; the chosen day and a
  range's ends have the edge and a bold number; marks are dots or numbered badges.
- Touch: 44 px cells and targets; the field is 16 px text so iOS does not zoom.
- **Motion:** only short transitions on hover and the popover's fade in. Reduced motion, Calm and Performance mode
  turn them all off. Reduce transparency gives a solid popover; higher contrast stronger hairlines; forced colours
  the system ones with a plain outline.

**Tokens:** `--calendar-edge` (the edge on the chosen day, the focus ring and the field's ring; a gradient, default
accent to accent-2), `--calendar-edge-line` (the popover's top edge), `--calendar-heat-ink` (the heat colour, default
`--accent`), `--calendar-cell` (the day size: 30, 34 or 56 px by size, 44 px on touch). Otherwise only maia tokens:
`--ink*`, `--hairline*`, `--glass-strong`, `--radius-*`, `--ease`, `--control-*`, `--font`, `--mono` and the status
hues for mark tones. Dark only.
