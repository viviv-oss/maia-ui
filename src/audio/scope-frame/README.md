# ScopeFrame

A quiet sunken window around a canvas, for a spectrum, a waveform or a scope. The caller draws into the canvas.

```tsx
const canvas = useRef<HTMLCanvasElement>(null);
<ScopeFrame label="Spectrum" height={160} canvasRef={canvas} />
```

- `canvasRef`: a ref to the canvas. The canvas fills the frame; the caller sizes its drawing buffer and draws.
- `height`: px, default 120. The frame takes the full width of its parent.
- `label`: a small caption in the top-left corner. It never takes the pointer.
- **Accessibility:** the label is visual only, and the canvas has no role or name. If the picture carries meaning, give it
  a text alternative nearby (a `LevelMeter`, a caption, a readout).
- **Motion:** none of its own. Whatever the caller animates in the canvas should stop or slow under Reduce Motion.
- Tokens: `--surface-sunken`, `--surface-sunken-border`, `--radius-card`, `--ink-faint`.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--scope-frame-sheen`: default `inset 0 1px 0 rgba(255, 255, 255, 0.06)`.
