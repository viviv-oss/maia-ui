# LiveInputBadge

New in maia-ui, 6 Dec 2026 (made for ozo's sample-anything engine, nemen). The privacy light for any page that listens
to a microphone, a line input, a browser tab or the system sound.

```tsx
<LiveInputBadge inputs={[{ id: 'mic', kind: 'mic', label: 'Microphone' }]} onStop={stop}
  note="In memory only. Nothing leaves this device." idle="Nothing is listening." />
```

- While anything is live: a dot, what is live (`liveInputSummary`: "Live: Microphone and Tab audio"), the `note` on
  where the sound goes, and a Stop button per input (`aria-label` "Stop Microphone"). Without `onStop`, no buttons.
- Kinds `mic`, `line`, `tab` and `system` hear the outside world (`liveIsPrivate`): the pill turns red (`--error`)
  and the dot pulses slowly. A `bus` (an app's own sound) shows the live green and no red.
- `role="status"` with `aria-live="polite"`, so a screen reader hears inputs open and close.
- Reduce Motion (the media query or `html[data-motion="reduce"]`) keeps the dot still. Stop buttons are 44 px tall on
  touch screens.
- Always show it while a device or tab is open, and stop the device's tracks on Stop, so the browser's own indicator
  goes off too.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--live-input-on`: default `rgba(255, 255, 255, 0.04)`.
