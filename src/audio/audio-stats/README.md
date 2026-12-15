# AudioStatsReadout

An "under the hood" strip that opens to a small panel of numbers measured in the visitor's own browser: downloads, time
to first sound, dropouts, frame rate and, in full, every audio fact.

```tsx
const stats = useMemo(() => new AudioStatsCollector(), []);
<AudioStatsReadout collector={stats} note="Nothing is streamed." />
```

- `collector`: an `AudioStatsCollector` (from `src/lib/audioStats.ts`). The readout starts it, takes snapshots and stops it.
- `active`: false draws nothing and stops collecting (default true).
- `defaultOpen`, `title` (default "Under the hood"), `note` (a line at the foot of the panel), `kbps` (the comparison
  stream's bitrate, default 160), `refreshMs` (default 500, never faster).
- `mode`: `inline` (a strip in the flow, default) or `overlay` (a corner of the screen, over visuals). In overlay,
  `corner` (`top-left`, `top-right`, `bottom-left`, `bottom-right`, default `bottom-right`) and `within` (`screen`, fixed,
  default; or `parent`, inside the nearest positioned parent).
- **Levels:** Simple (four numbers) or Full (grouped: Sound, Audio engine, Page, This device), chosen with a Segmented
  switch and remembered per browser (`readStatsLevel()`).
- **Status chips:** each shown only when measured true ("Ready offline", "Running on this device", "Nothing uploaded").
- **Accessibility:** the strip is a `button` with `aria-expanded` and `aria-controls`; the panel is a `region` named by
  `title`; the switch is a radio group named "Detail"; Full groups are labelled sections; rows are `dt` and `dd` pairs.
  Until the first reading the strip says "reading…".
- **Reduce Motion:** the numbers never animate. Reads at most twice a second, once a second under Reduce Motion, Calm or
  Performance mode, and only while on screen and the tab is visible.
- 44 px strip on touch screens. On a narrow screen the strip keeps two numbers and rows stack.
- Tokens: `--as-accent` (default `--accent`) marks the figures; also `--ink`, `--ink-dim`, `--ink-faint`, `--hairline*`,
  `--glass`, `--live`, `--mono`, `--radius-pill`, `--panel-surface*`, `--focus-ring` and `--focus-ring-outline`.
