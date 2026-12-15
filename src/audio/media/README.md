# MediaFrame and MonthCalendar

## MediaFrame

Previews one still or loop at its own aspect ratio, with its size (or your label) under it.

```tsx
<MediaFrame src="/promo/loop.mp4" poster="/promo/loop.jpg" alt="The mixer, scrolling" width={1080} height={1350}
  label="portrait 1080×1350" maxHeight={200} onOpen={() => open(id)} selected={id === picked} />
```

- `alt` is required: a still or a loop with no words is not described.
- `kind`: `image` or `video`; worked out from the address (`.mp4`, `.webm`, `.mov`, `.m4v`) when left out.
- `width` and `height`: the natural size, for the ratio before it loads and the caption when there is no `label`.
- `maxHeight`: the tallest it draws (default 260); the box keeps its ratio inside.
- `fill`: fill the parent's width and crop to it (`object-fit: cover`) instead of fitting inside `maxHeight`, for a
  card or a banner.
- `onOpen` makes the frame a button (open it larger, select it); `selected` shows it pressed.
- `poster`: a still of the loop, shown while it loads.
- `reducedMotion`: overrides the system and comfort setting (previews, tests, a page's own still mode).
- A loop plays muted, inline and looping, with a Pause button over it (WCAG 2.2.2).
- **Reduce Motion:** a loop with a `poster` becomes that still image (same alt, no video, nothing loads). Without a
  poster the video stays, not playing, with its controls.
- **Accessibility:** an image's `alt`, or the video's `aria-label`; the open button is named "Open alt" with
  `aria-pressed`; the pause button is "Pause alt" or "Play alt", and sits beside the open button, not inside it.
- Colours: `--surface-sunken` and `--surface-sunken-border` for the box, `--live` when selected, `--ink-dim` and
  `--mono` for the caption, `--focus-ring-outline` and `--focus-ring` for focus.

## MonthCalendar

A month of days with marks (planned posts, say) that you pick a day from.

```tsx
<MonthCalendar label="Post calendar" month={month} onMonthChange={setMonth} today="2026-12-06"
  selected={day} onSelect={setDay} marks={{ '2026-12-08': { count: 2, title: 'Two posts' } }} />
```

- `month`: `YYYY-MM`; Previous and Next call `onMonthChange` with the next month (across years too).
- `marks`: by day, `YYYY-MM-DD`: `{ count?, done?, tone?, title? }`. Up to three dots show; `done` greys them,
  `tone` `warn` or `good` colours them, `title` is the hover text.
- `selected` and `onSelect`: the picked day. `today` is passed in, so tests and time zones agree.
- `weekStart`: 1 for Monday (default), 0 for Sunday.
- **Keys:** every day is a button; Tab moves between them, Return or Space picks.
- **Accessibility:** a labelled group; the title (with the label for screen readers) is a polite live region, so a
  month change is read. Each day is named in full, "8 December 2026, today, 2 planned, done, title", with
  `aria-pressed` for the pick. Days are at least 44 px tall.
- Colours: `--ink`, `--ink-dim`, `--hairline` (today), `--live` (the pick and dots), `--warn`, `--focus-ring-outline`
  and `--focus-ring`.
- `monthDays` and `shiftMonth` are exported.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--month-cal-day-hover`: default `rgba(255, 255, 255, .05)`.
- `--month-cal-day-on`: default `rgba(255, 255, 255, .1)`.
- `--month-cal-good`: default `#6fd6a0`.
