# PlayOrb, audio stats and OfflineBadge

New in maia-ui, 6 Dec 2026. Two brand-neutral pieces for pages that make sound in the browser: a large play/pause
button that invites a press, and an honest "under the hood" readout of measured numbers.

## PlayOrb

```tsx
<PlayOrb playing={playing} busy={starting} onToggle={toggle} getLevel={() => level}
  label={{ play: 'Play ozo fm', pause: 'Pause ozo fm' }} size={132}
  status={playing ? 'Now playing: acid · A minor' : ''} hint="Press play: it's made live in your browser">
  {/* your skin: stars, a lens, a holo disc… drawn behind the icon, aria-hidden */}
</PlayOrb>
```

- A real `<button>`; its `aria-label` switches between `label.play` and `label.pause`. Focus ring on `:focus-visible`.
- Never under 44 px (`size` is clamped).
- **Audio starts only from the press.** The orb calls `onToggle` and nothing else.
- **Level ring:** while `playing`, `getLevel()` (0..1) is read about 20 times a second, only on screen and with the tab
  visible, and written straight to the DOM as the ring's arc and `--orb-level` on the root (no React renders).
- **Hint:** shown after `hintDelay` ms (default 4000) without a press, gone for good once pressed.
- **Pulse:** one slow swell every `--orb-pulse` (5 s), only while stopped. Reduce Motion (OS or comfort setting), Calm
  visuals and Performance mode stop it and leave a still glow. Nothing flashes.
- **Skinning:** `--orb-a`, `--orb-b`, `--orb-face`, `--orb-ink`; children go in `.play-orb-skin` (clipped to the disc).
  Brand colours stay in the app.

## Audio stats

`AudioStatsCollector` (no UI, `src/audioStats.ts`) plus `AudioStatsReadout` (a strip that opens to a panel).

```tsx
const stats = useMemo(() => new AudioStatsCollector({
  context: () => ctx, analyser: () => player?.analyser ?? null,
  voices: () => n, engines: () => 3, worklets: () => 4, lufs: () => meter?.shortTerm ?? null,
  classify: (u) => (u.includes('/fm-engine/') ? 'engine' : defaultClassify(u)),
}), []);
stats.markPress();            // in the click that starts sound: time to first sound counts from here
stats.markStop();             // on pause: listening time stops counting
<AudioStatsReadout collector={stats} active={pressedOnce} note="Nothing is streamed." />
```

Every number is measured in the visitor's own browser, or it says it isn't shown there:

| Reading | From |
|---|---|
| Downloaded (page · engine · sounds) | Resource Timing `transferSize` (navigation + resources); cache hits and cross-origin files without Timing-Allow-Origin are counted apart |
| Time to first sound | the press to the first non-silent sample at the analyser (polled each frame, up to 15 s) |
| Audio load | `AudioContext.renderCapacity` (average and peak) where supported; otherwise the output clock's jitter from `getOutputTimestamp()`, labelled an estimate |
| Dropouts | seconds in which the audio clock lost over 5 ms against the wall clock, plus the browser's own underrun count where it has one |
| Sample rate, base and output latency, render quantum, 32-bit float, output channels, state | the `AudioContext` |
| Output device | `enumerateDevices()` label, only if the page already has permission; never asks |
| Worklets, voices, engines, LUFS | the app's readers (omit them and the row says so) |
| Frame rate | requestAnimationFrame over the last second |
| Memory | `measureUserAgentSpecificMemory()` only when cross-origin isolated (every 20 s); else `performance.memory` (Chromium, labelled approximate); else "not shown in this browser" |
| Logical cores, cross-origin isolated | `navigator.hardwareConcurrency`, `crossOriginIsolated` |
| vs a 160 kbps stream | `streamBytes(listened s)` (1.2 MB a minute) against what the page downloaded in all |

**Two levels:** Simple (downloaded, first sound, audio load or dropouts, frame rate) and Full (everything above,
grouped). The choice is remembered per browser (`localStorage` `maia-ui.audio-stats.level`).

**Cost:** one rAF timestamp per frame while active; everything else is read when the readout refreshes, at most twice a
second (once a second under the comfort settings), never while hidden or off screen. Numbers never animate.

Pure helpers for other UIs (the ozo HUD draws the same rows): `simpleRows`, `fullRows`, `statsStrip`, `splitTransfers`,
`defaultClassify`, `streamBytes`, `quantumMs`, `memorySource`, `fmtBytes`, `fmtMs`, `FrameRate`, `ClockDropouts`,
`CallbackJitter`.

## Overlay mode

`<AudioStatsReadout mode="overlay" corner="top-right" within="screen" | "parent" />` puts the strip (and its panel) in
a corner on top of visuals, on glass so it stays readable. `within="parent"` pins it inside the nearest positioned
parent (a canvas frame) instead of the screen. The status chips sit above the strip.

## Live status lines

Each appears only when it is measured true (`statusLines(snapshot)`):

| Line | When |
|---|---|
| **Ready offline** | a service worker controls the page and every asset it needs answers from `caches.match` (see below). While caching: **Saving for offline… n/m**. No service worker: nothing. |
| **Running on this device** | the context is running and Resource Timing shows no audio fetched since the press (sound files, or `audio`/`video` initiators). The engine's own code may load once at the first press; that is code, not audio. |
| **Nothing uploaded** | zero requests with a body since the counter was installed: `installUploadCounter()` wraps `fetch`, `XMLHttpRequest.send` and `navigator.sendBeacon` to count only (it never blocks or changes a request). Install it as early as the page can; without it the line is left out. |

## OfflineBadge

```tsx
<OfflineBadge explainer="Everything you hear is made on your device; no connection needed after the first load." />
<OfflineBadge assets={() => fetch('/sw-assets.json').then((r) => r.json())} />   // the service worker's own list
```

"Works offline" only when it is true: a service worker controls the page and every asset is in the Cache Storage.
"Saving for offline… n/m" while it caches (`showSaving={false}` hides that), and nothing at all otherwise. Never
hard-coded. The explainer shows on hover, keyboard focus and tap. The asset list defaults to the page plus every
same-origin file it loaded (`pageAssets`); pass the service worker's precache list when it has one. `useOfflineState`,
`checkOffline`, `watchOffline` (re-checks every 2 s while saving, on `controllerchange`, and stops once ready) and
`offlineState` are the pieces underneath. `--ob-accent` (default `--live`) colours the dot.
