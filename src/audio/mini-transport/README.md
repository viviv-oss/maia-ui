# MiniTransport and VolumePopover

New in maia-ui, 7 Dec 2026 (made for ozo fm, where the listener can hide every panel). When a page folds or hides its
own controls, pause and volume should never go with them. These two keep them one tap away.

```tsx
<MiniTransport corner="bottom-right" playing={playing} onPlay={toggle} volume={volume} onVolume={setVolume}>
  <IconButton aria-label="Show the controls" onClick={showControls}><ExpandIcon size={16} /></IconButton>
</MiniTransport>

<VolumePopover value={volume} onChange={setVolume} />   {/* the same volume button, inside a bar */}
```

- **MiniTransport:** a compact glass pill: `PlayButton`, then a `VolumePopover`, then any `children` (small
  `IconButton`s). A named group (`label`, default "Playback").
  - `corner` pins it (`top-left`, `top-right`, `bottom-left`, `bottom-right`), inside the safe areas, offset by
    `--mini-transport-x` / `--mini-transport-y` (16 px). Omit it to place the pill yourself.
  - Bottom corners open the volume slider upwards, top corners downwards, and edge corners open it inward.
  - `playLabels` renames the play button (for example "Starting" while audio wakes up).
- **VolumePopover:** a round volume button. The slider (maia-ui `Slider`, `display` "80%" or "Muted") opens:
  - on hover with a mouse, closing a moment after the pointer leaves;
  - on a tap or click (touch, keyboard), closing on a press outside or Escape (focus goes back to the button).
  - The button takes the slider keys while focused, without opening anything (`volumeKey`): arrows step (`step`,
    default 0.05), Shift+arrows and PageUp/PageDown a tenth, Home mutes, End is full. Space and Enter open it.
  - Muted shows a slash through the speaker. `direction` (`up` or `down`), `hover` (default true).
- Helpers: `volumeWords(v)` ("Muted" or "80%"), `volumeKey(key, shift, v, step)`.
- 44 px targets on touch screens. The only motion is the panel's 120 ms fade, gone under Reduce Motion (the media query
  or `html[data-motion="reduce"]`).
- Brand-neutral: colours come from the tokens (`--glass-strong`, `--hairline*`, `--focus`); an app tints the play
  button through its own `.play-button` rule.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--volume-pop-button`: default `rgba(255, 255, 255, 0.04)`.
- `--volume-pop-button-hover`: default `rgba(255, 255, 255, 0.08)`.
