# SoundLocator and SoundLocatePopover

New in maia-ui, 7 Dec 2026 (made for ozo's global transport): "what is making that noise?" in one click.

```tsx
<SoundLocatePopover count={rows.length} rows={rows} getLevel={(id) => levelOf(id)}
  onJump={go} onSolo={solo} onMute={mute} onStop={stop} footer={<>Buffer 0.4 s · load low</>} />
```

- **Rows:** `{ id, name, kind, where?, muted?, soloed?, noMeter? }`. The row shows the name, then "kind · where" under it, a
  live level bar and four buttons (Go, Solo, Mute, Stop; only the ones you pass handlers for). Solo and Mute are
  `aria-pressed`; a muted row dims, a soloed one gets the accent border.
- **Level:** `getLevel(id)` is linear 0..1, read about 20 times a second while the list is on screen and the tab visible,
  mapped by `transportMeter` (-60..0 dB) onto a CSS variable per row; no React re-render. `noMeter` rows show "playing".
- **Popover:** `SoundLocatePopover` is a small button (search glass and the count) that opens the list below
  (`direction` "down", default) or above it; Escape or a press outside closes it; `onOpen` lets the app refresh its rows.
- 44 px targets on touch. The only motion is the level bar.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--sound-locator-row`: default `rgba(255, 255, 255, 0.03)`.
