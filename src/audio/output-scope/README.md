# OutputScope

A live output screen for an audio engine, drawn from the engine's own AnalyserNode (it never makes one of its own),
with four views and a level readout.

```tsx
<OutputScope label="Output" caption="Output" live={playing} sources={() => [engine.analyser, engine.layer]}
  height={180} resizable storageKey="app:scope" />
```

- **Views,** chosen with a Segmented toggle under the screen:
  - `wave`: a triggered oscilloscope, auto-scaled so a quiet signal still shows its shape, with the peak envelope as
    a faint band and the RMS level as two guide lines. A second source (a layer) draws as a dim trace.
  - `spectrum`: log frequency, a smoothed filled curve with peak hold.
  - `both`: the two stacked.
  - `waterfall`: a scrolling spectrogram.
- `sources()`: the analysers, main first. Read four times a second, so a closure over an engine that loads later is
  fine. A second source adds to the level.
- `live`: draw only while true; otherwise one quiet idle line and no frames at all.
- `view` (controlled) with `onViewChange`, or `defaultView` (default `both` when `height` is 120 or more, else
  `wave`). `views` limits the toggle; one view or none hides it. `storageKey` remembers the choice in localStorage.
- `readout`: the numeric level, "−18 dB · pk −6" (default on). Off, the meter stays for screen readers.
- `resizable`: a drag handle under the screen changes its height between `minHeight` and `maxHeight` (default 72 and
  420), remembered under `storageKey + ':h'`. Double-click puts `height` back.
- `palette`: `{ stops, core?, dim? }`; the stops sweep as the trace's gradient and the waterfall's heat scale.
  Without it, the `--os-*` properties.
- `performance`: force Performance mode on or off; else `<html data-performance="on">`.
- `height` (default 96), `caption`, `className`, `style`.
- **Keys:** the view toggle is a Segmented control. The height handle takes focus: Down makes it taller, Up shorter
  (10 px, Shift 40), Home and End go to the limits.
- **Accessibility:** a group named `label`; the canvas is an image named for the view ("Output: waveform above spectrum",
  with ", idle" while not live). The level is a `meter` named "label level", -100 to 0 dB, with a spoken value ("−18 dB RMS, peak −6 dB" or
  "silent") updated four times a second. The handle is a `separator` named "label height" with its range.
- **Motion:** 30 fps with a slow sheen drift; Calm visuals stops the drift; Reduce Motion (system or
  `data-motion="reduce"`) drops to 2 fps with no drift; silence drops to 4 fps; Performance mode draws one plain line
  at 8 fps with no glow, and hides the grid and scanline layers. Nothing while offscreen, in a hidden tab or not live.
  Every scope on the page shares one ticker and allocates nothing per frame.
- Colours: `--os-1` to `--os-4` (the sweep, `--accent` and `--accent-2` by default), `--os-core` (`--ink`), `--os-dim`
  (`--ink-faint`), `--os-ground`, `--os-grid` and `--os-edge` (`--hairline-soft`), `--os-scan`, `--os-depth`.
  More contrast uses `--hairline-strong` and `--ink-dim`; Reduce Transparency drops the scanlines.
- `outputScopeCost()` reports each live scope's draw cost. `blockStats`, `findTrigger`, `scopeGain`, `logBands`,
  `dbUnit`, `levelText`, `scopeMode`, `parseColour`, `heatScale`, `ScopeRenderer` and `SCOPE_VIEWS` are exported.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--output-scope-sheen`: default `inset 0 1px 0 rgba(255, 255, 255, 0.06), inset 0 -22px 30px -24px var(--os-depth)`.
- `--output-scope-glass`: default `repeating-linear-gradient(to bottom, var(--os-scan) 0 1px, transparent 1px 3px), radial-gradient(120% 90% at 50% 50%, transparent 60%, rgba(0, 0, 0, 0.35))`.
