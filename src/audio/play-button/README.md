# PlayButton

The one light, round button that starts and stops playback. **Audio must only start from this click:** never start sound
on page load, on hover or from a timer; call your audio start (and resume the AudioContext) inside `onClick`.

```tsx
<PlayButton playing={playing} onClick={() => (playing ? pause() : start())} />
```

- `playing`: shows Play when false, Pause (or Stop) when true. The app owns the state.
- `onClick`: the user's press. This is where audio starts.
- `stopKind`: what it shows while playing, `pause` (default, resumable) or `stop`.
- `small`: 30 px instead of 36 px, for dense panels.
- `label`: `{ play, stop }` to rename it (for example "Starting" while audio wakes up). Default "Play" and "Pause" or "Stop".
- **Accessibility:** a real `button` with `aria-pressed` (true while playing) and a name for the action it will take:
  "Play" when stopped, "Pause" or "Stop" when playing. The icon inside is decorative.
- **Touch:** at least 44 px under a finger (`pointer: coarse`), 36 px with a mouse.
- **Motion:** a 0.2 s colour and scale change on hover and press, cut to nothing under Reduce Motion.
- Tokens: `--ease`; the fill is `--ink-solid` and the icon `--ink-on-solid`, the hover fill `--play-button-hover` (below).

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--play-button-hover`: default `#fff`.
