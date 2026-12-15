# Equalizer

Three small bars that bounce while something plays: a "now playing" mark for a row, a chip or a track list.

```tsx
<span className="track-row">{playing ? <Equalizer /> : null} {title}</span>
```

- **Props:** none. Show it while something plays and take it away when it stops; it does not know the level (for bars
  that follow real levels, use `SpectrumBars`).
- **Accessibility:** decorative, `aria-hidden="true"`. Say "playing" in the text or the name of what it sits beside.
- **Motion:** each bar runs an 0.85 s loop (`equalize`), the three out of step. Under Reduce Motion (`html[data-motion="reduce"]`,
  which follows the system setting once the comfort settings are installed) and the basic tier the loop stops at once.
- 10 px tall, 2 px bars, 2 px apart; the bars take `currentColor`, so set `color` on it or its parent to tint it.
- Tokens: `--equalizer-bar` (below).

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--equalizer-bar`: default `rgba(255, 255, 255, 0.85)`.
