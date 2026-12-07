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
