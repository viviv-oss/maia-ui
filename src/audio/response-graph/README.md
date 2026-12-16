# ResponseGraph

A big frequency-response editor for EQs and filters: log frequency across, dB up, handles you drag. It draws what the
app hands it and does no DSP itself.

```tsx
<ResponseGraph label="EQ" freqs={FREQS} height={240} selected={sel} onSelect={setSel}
  nodes={bands.map((b) => ({ id: b.id, freq: b.freq, gain: b.gain, q: b.q, tag: String(b.id), label: `Band ${b.id}`, off: !b.on }))}
  curves={[...perBand.map((db) => ({ db, dim: true })), { db: total, main: true }]}
  onMove={(id, freq, gain) => setBand(id, { freq, gain })} onQ={(id, k) => setBand(id, { q: q(id) * k })}
  onAdd={addBand} onToggle={toggleBand} onRemove={removeBand} onGesture={undoStep} />
```

- **For an EQ:** one `nodes` entry per band (`id`, `freq`, `gain`, `q`, a `tag` number, a spoken `label`, `color`,
  `off`; `fixedGain` for cuts and notches, whose handle only moves sideways). `onMove(id, freq, gain)` takes the drag
  and sets frequency and gain; `onQ(id, factor)` takes the wheel and multiplies Q by `factor`. `curves` holds each
  band's response (`dim`) and the total (`main`, which glows and fills), all sampled at `freqs`. `selected` and
  `onSelect` follow the picked band; `onAdd`, `onToggle` and `onRemove` add, switch and remove bands; `onGesture`
  marks the start and end of a drag, for one undo step.
- `freqs`: the frequencies every curve and shade is sampled at.
- `shades`: `{ lo, hi }` ranges, such as a dynamic band's travel. `marks`: `{ lo, hi, label? }` frequency regions
  (a masking hint). `spectrumRange`: the spectra's floor and ceiling in dBFS (default -96 to 0).
- `live()`: polled each frame for fast data: `spectra` (pre filled, post as a line), moving `shades`, `curves`,
  `marks` and `dynamic` offsets by node id (a tick shows where a dynamic band's gain has gone). React re-renders only
  on edits.
- `fps`: frames per second for live data (default 30, 8 in Performance mode); 0 draws only on changes.
- `minHz` and `maxHz` (default 20 and 20000), `range` (± dB, default 18), `height` (default 320), `performance`,
  `className`.
- **Pointer:** drag a handle to move it (Shift for fine), wheel over or near a handle for its width (the selected one
  otherwise), double-click empty space to add, double-click a handle to zero its gain, Alt-click to switch one on or
  off.
- **Keys:** the canvas takes focus. Tab and Shift-Tab pick handles inside it (past either end, focus leaves), Left and
  Right move a semitone in frequency (Shift a quarter), Up and Down 0.5 dB (Shift 0.1), `[` and `]` change width,
  Delete or Backspace removes, Space or Return switches on or off, Escape lets go.
- **Accessibility:** an `application` canvas whose name gives the label and the gestures; a polite live region speaks
  the picked handle ("Band 2: 900 Hz, −4 dB, Q 2.00").
- **Motion:** Reduce Motion keeps the drawing but drops the glow. Performance mode (prop, or
  `<html data-performance="on">`) draws at 8 fps or less with no glow or fills, plain lines and plain numbers. It
  pauses offscreen and in hidden tabs. In a plugin window, `<html data-live="always">` keeps the live drawing going
  even when the host's WebKit wrongly says the page is hidden (a timer stands in for stalled animation frames); the
  host decides when live data flows.
- **Right-click:** `onContextMenu(hit)` gets what's under the pointer (a handle's id, or null for empty space), the
  frequency and gain there, and the point to open maia-ui's `ContextMenu` at. A right-click on a handle picks it first;
  the context-menu key or Shift-F10 opens it for the picked handle. Right-click never starts a drag.
- **Size:** `height` takes pixels or any CSS height, so `"100%"` fills a flex or grid cell and the drawing follows
  every resize.
- Colours: `--rg-accent` (else `--accent`), `--rg-grid` (`--hairline-soft`), `--rg-grid-major` (`--hairline`),
  `--rg-text` (`--ink-faint`), `--rg-dim` (`--ink-dim`), `--rg-spectrum-pre`, `--rg-spectrum-post` (the accent),
  `--rg-mark` (`--error`), `--rg-bg`, `--focus` for the picked ring, and `--focus-ring-outline` and
  `--focus-ring-inset` for keyboard focus. Node, curve and shade colours may be `var(--x)`; they are resolved for the
  canvas.
- `freqToX`, `xToFreq`, `dbToY`, `yToDb`, `formatHz`, `formatDb`, `freqGrid`, `hitNode` and `describeNode` are exported.


## A popover beside the selected handle

`onSelectedAnchor(a)` hands over the selected handle when the selection changes (null with none): `a.element` is the
canvas and `a.box()` the handle's live box. Give them to a Popover and it opens beside the handle and follows it while
it is dragged; InlineNumbers inside edit the band in place.

```tsx
const [a, setA] = useState<GraphAnchor | null>(null);
const canvas = useMemo(() => ({ current: a?.element ?? null }), [a]);
<ResponseGraph … onSelectedAnchor={setA} />
<Popover open={!!a && !!band} anchor={canvas} at={a?.box} prefer="above" label="Band" onClose={() => select(null)}>
  <InlineNumber label="Frequency" scale="log" format={formatHz} … />
</Popover>
```

`nodeBox(node, canvasBox, scale, radius = 12)` is the same box as a pure function.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--response-graph-ground`: default `rgba(6, 8, 12, 0.55)`.
- `--response-graph-ground-solid`: default `rgb(8, 10, 14)`.

## Sheen (the Holo look)

`sheen={{ stops: VIVIV_HUES, core: '#d8fbff' }}` dresses the graph in ozo's Holo look: the main curve and the output
spectrum sweep the stops left to right with a glow and a pale core, the input spectrum fills with them, and a faint
perspective floor sits under the grid. Leave it out for the plain accent look. Performance mode keeps the colours and
drops the glow, fills and floor; Reduce Motion drops the glow. The grid, labels and handles are the same either way, so
it never costs readability. Added 15 Dec 2026 for beleb.

## Band regions and split handles (a crossover)

Added 16 Dec 2026 for ozo's lowol, a split bass processor. The gallery card **ResponseGraph: band regions** shows it.

- `regions`: `{ lo, hi, color?, label? }` spans, each a faint wash in its colour fading down the graph, with its label
  at the top. `splitRegions(splits, minHz, maxHz)` cuts the range at a list of splits (n splits make n + 1 spans).
  `live().regions`, when given, replaces them for that frame, so the bands move with a moving split.
- **Split handles:** a node with `split: true` is a crossover point: a full-height guide in its colour with the
  handle on it. It moves only sideways (drag, Left and Right; Up, Down and double-click do nothing) and is grabbed
  anywhere along its guide. It is spoken by its frequency ("Split 2: 900 Hz").
- **A split that follows:** add `follows: true` and give its place each frame in `live().at` (`{ [id]: hz }`), e.g. a
  split riding the played note's fundamental. Its guide is dashed and its handle ringed; it is drawn, hit, dragged and
  anchored where it is seen. A drag still reports through `onMove(id, freq)`, and the app decides what that sets (lowol
  sets how far above the note the split sits). `placeNodes(nodes, at)` gives the nodes where they are drawn.

```tsx
<ResponseGraph label="Crossover" freqs={FREQS} height="100%"
  nodes={[{ id: 'x0', freq: rest, gain: 0, split: true, follows: true, tag: 'F' }, { id: 'x1', freq: 900, gain: 0, split: true, tag: 'X' }]}
  live={() => { const s1 = note.current.split; return { at: { x0: s1 }, regions: splitRegions([s1, 900]).map((r, k) => ({ ...r, color: vivivHue(k) })) }; }}
  onMove={(id, freq) => (id === 'x0' ? setAbove(freq / note.current.hz) : setSplit2(freq))} />
```
