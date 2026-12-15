# ScrubIndex

**ScrubIndex** is a slim column of short marks down the edge of a phone screen, like the A to Z rail in a contacts
list: press a mark to jump to its section, or drag along the column to scrub through them. Made for long pages on a
phone (the svo portfolio's timeline, 15 Dec 2026), where the marks are short commit hashes.

```tsx
<ScrubIndex items={[{ id: 'hero', mark: 'a1f0', label: 'Intro' }, …]} current={inView} onJump={(id) => document.getElementById(id)?.scrollIntoView()} />
```

- `items`: `{ id, mark, label }`. The mark is short (up to about five characters); the label is the accessible name
  and the bubble beside the finger while scrubbing.
- `onJump(id)`: the page scrolls. ScrubIndex never scrolls by itself, so the page decides smooth or instant (use
  instant under Reduce Motion).
- `current`: the section in view, drawn in the accent (`--scrub-accent`, else `--accent`).
- `side`: `'right'` (default) or `'left'`. Pure helpers: `scrubPick(y, height, count)`, `scrubKey(i, key, count)`.
- Style: `styles/scrub-index.css`.

**Accessibility**
- One tab stop (a listbox). Arrows, Home and End move the focus ring; Enter or Space jumps.
- Each mark is named by its full label; the mark itself is hidden from screen readers.
- Touch targets are 32 × 22 px each inside a column that takes the whole drag; scrubbing is the main way in.
- Motion: only a small lift of the held mark, off under Reduce Motion, Calm and the OS setting.
