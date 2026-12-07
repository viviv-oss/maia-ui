# HoloFoil

New in maia-ui, 7 Dec 2026 (`src/components/HoloFoil.tsx`, `foilMath.ts`, `src/styles/holo-foil.css`). An opt-in holo foil surface for a
card, in the family of the holographic QR: a rainbow foil that slides with the pointer, a soft glare, a gentle lean.

```tsx
<HoloFoil as="section" aria-label="Deploys" strength={0.55} tilt={6}>…the card…</HoloFoil>
<HoloFoil enabled={prefs.foil} shader={false}>…</HoloFoil>
```

| Prop | Meaning |
| --- | --- |
| `enabled` | Draw the foil at all (default true). Off renders the plain surface with nothing added. An app gates it behind its own "Experimental" switch. |
| `shader` | Add the WebGL pattern on top of the CSS foil (default true). No WebGL: the CSS foil alone. |
| `strength` | 0 to 1 (default 0.55). |
| `tilt` | Largest lean in degrees at the edge (default 6; 0 is flat). |
| `as` | `div` (default), `section`, `article` or `li`. Other props (`aria-label`, `className`, `style`, `tabIndex`…) go to the element. |
| `mode` | `off`, `still` or `live`: overrides the system and Comfort settings (tests, previews). |

## How it behaves

- **Pointer, finger, keyboard.** A mouse aims the foil while it hovers; a finger while it drags (vertical scroll still works); keyboard focus
  (focus-visible) holds a fixed, gentle angle.
- **Light on the main thread.** The foil is CSS variables (`--hf-x`, `--hf-y`, `--hf-on`, `--hf-rx`, `--hf-ry`) plus an easing loop that runs
  only while a card is moving and stops when it settles. The shader uses **one shared WebGL context** for every card: a frame is drawn only for
  the card being aimed at and copied into that card's own 2D canvas, then kept. A board of twenty cards costs nothing while idle. The canvas
  is capped at 512 px a side.
- **Reduce Motion and Performance mode:** one still foil (no lean, no loop, the shader drawn once at a fixed angle). Forced-colors hides the foil.
- **Brand-neutral and dark.** The foil hues are its own (pearl, pink, gold, green, blue, violet); no tokens of an app. Overlays are
  `pointer-events: none` and `aria-hidden`, so they never take a click or reach a screen reader.

Plain code: `foilMode`, `foilFromPoint`, `foilTarget` (the easing step), `FOIL_FRAG` and `FOIL_VERT` (the shader source).

## Tuning (7 Dec 2026)

HoloFoil also takes `hue` (0 to 360, shifts the colours) and `speed` (0.25 to 2, how fast the foil follows the pointer and slides). An app that
lets its owner tune the foil keeps one `FoilSettings` and hands it over:

```tsx
const store = createFoilStore(localStorage, 'my.foil');     // get, set(patch), reset, subscribe; saved as JSON
const s = useFoilSettings(store);
<HoloFoil {...foilProps(s)} hue={s.hue} speed={s.speed}>…</HoloFoil>
<FoilControls value={s} onChange={store.set} onReset={store.reset} />      // on/off, Strength, Hue Shift, Shimmer Speed, Lean, Reset
<FoilControls quick value={s} onChange={store.set} />                       // on/off and Strength only: for a card's menu
```

`FoilSettings` is `{ enabled, strength 0..1, hue 0..360, speed 0.25..2, lean }`; `DEFAULT_FOIL`, `clampFoil`, `parseFoil`, `sameFoil`. Reduce Motion and
Performance mode still win: the foil holds still and the card does not lean whatever the settings say.
