# HuePicker

Added 17 Dec 2026 for Rakar, the Viviv FX Rack (ozo-plugins), so a person can colour-code the modules and groups in a
rack in one press. New in maia-ui. The **ozo ports** folder in the gallery.

A short row of round swatches that acts as one radio group: press one, or use the arrows (they wrap), Home and End. The
picked swatch gets a ring in its own colour; keyboard focus gets the designed focus ring. An optional **Auto** swatch
first means "no colour of its own" (value `-1`), drawn half filled with what Auto gives now.

```tsx
<HuePicker label="Colour of sosos" colors={hues} value={slot.hue} onChange={(hue) => edit({ hue })}
  auto="By Position" autoColor={hues[index % hues.length]} />
```

## Props

- `label`: the group's spoken name. Each swatch is "Colour N", Auto is named by `auto`.
- `colors`: CSS colours, in order (the page's palette).
- `value`: the picked index, or `-1` for Auto. `onChange(index)`.
- `auto`, `autoColor`: show the Auto swatch, and the colour it stands for.
- `size`: `'sm'` (14 px, default) or `'md'` (18 px).

`hueStep(key, at, count, hasAuto)` is the key maths, exported and tested.
