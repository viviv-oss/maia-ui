# HoloQr: holographic QR codes

New in maia-ui, 6 Dec 2026. A QR code that looks like a hologram and still scans.

```tsx
<HoloQr value={url} label="QR code for the ozo dev link" />
<HoloQr value={url} size={196} mark="/brand/mark.svg" />            // a centre mark (image drawn into the code)
<HoloQr value={url} mark={<MyLogo />} />                             // or a node laid over the cleared centre
<ShareLink url={url} label="inbox" qrMark="/brand/mark.svg" />       // ShareLink's QR toggle uses HoloQr
```

Plain pages (no build step) load `maia-ui/qr` (`src/qr.js`, served by the Quark shell as `/maia-qr.js`):

```js
const { mountHoloQr } = await import('/maia-qr.js');
const h = mountHoloQr(box, url, { size: 196, label: 'QR code for this page' }); // h.destroy() when done
```

## The look

- **Liquid modules:** each module is a soft rounded square; bridges to lit neighbours melt runs and blocks into one shape.
- **Finder eyes:** rounded rings with a lit core (the core colour, near white, with a brighter glow).
- **Sheen:** an iridescent gradient across the code; its colours drift once every 11 s and it leans with the pointer
  (desktop) or the phone's tilt (`deviceorientation`; no permission prompt is raised). A soft light band crosses the
  modules once every 7 s. Nothing changes faster than that, far under 3 Hz.
- **Ground:** dark, with a faint glow of the sheen behind the code and a small glow under the modules.
- **Mark slot:** `mark` clears a centred box (`markSize`, default 0.22 of the code) on a ground-coloured plate; the code
  switches to error correction H. If the text is too long for H at version 10 (over 119 bytes), the mark is dropped.

The code is lit modules on a dark ground (an inverted code). The iPhone and Android cameras read these; so do jsQR
and zbarimg with `-Stest-inverted`.

## Colours (brand-neutral)

maia-ui carries no brand colours. In order: the `colors`, `ground` and `core` props, then the CSS variables on or above
the code, then a neutral pearl (`QR_NEUTRAL`).

```css
:root { --qr-ground: #05050a; --qr-sheen-1: #7cf3ff; --qr-sheen-2: #a99bff; --qr-sheen-3: #ff8fd6; --qr-sheen-4: #ffd59a; }
```

Any sheen colour under 7:1 contrast against the ground (9:1 for the core) is lifted toward white, so a dark palette
cannot make a code unscannable.

## Comfort

Still (one frame, sheen frozen, no band, no tilt) under Reduce Motion, Calm visuals or Performance mode (the
`data-motion`, `data-calm` and `data-performance` attributes maia-ui's comfort store writes, or the OS setting when
nothing is chosen), or with `still`. No flashing (`data-flashing="off"`) drops the band. It redraws when any of these
change. The loop runs at about 30 fps and stops once the code leaves the page.

## Access

`HoloQr` is `role="img"` with `label` as its name; the canvas inside is hidden from screen readers. Too-long text
renders nothing (`ShareLink` then hides its QR button), so the link and Copy always remain.

## Proof it scans

- `tests/qr-holo.test.tsx`: every error correction level decodes back with jsQR, at versions 1 to 10; a cleared mark
  box at 0.12 to 0.5 of the code still decodes at H.
- `bun run test:qr` (`tools/qr-decode.ts`): renders each variant in headless Chrome or Brave (a throwaway profile, no
  window): 2 texts (a short tailnet link, v3/v4, and a page link, v5/v8) x neutral and spectrum colours x with and
  without a mark (a ring-and-dot, the hardest kind, since it looks like a finder eye) x 3 sizes (252, 336 and 504
  device px: the default 168 px code on 1.5x, 2x and 3x screens) x 5 frames (sheen phases with tilts and band
  positions) x sharp and camera-softened (a blur of a fifth of a module): 240 PNGs. Each PNG is read back and must
  decode with jsQR and, when installed (`brew install zbar`), zbarimg. `--out DIR` keeps the PNGs.

Learned while tuning: a mark that looks like a finder eye (a ring around a dot) drawn large confuses jsQR, so the mark
is drawn at 40 % of its slot; heavily rounded finder eyes fail jsQR's diagonal check, so the eyes' corners stay at
about a quarter of their width.

## API

- `HoloQr` props: `value`, `size` (168), `label`, `mark`, `markSize`, `colors`, `ground`, `still`, `className`, `style`.
- `mountHoloQr(host, text, opts)` returns `{ canvas, model, redraw, destroy }`.
- `drawHoloQr(ctx, model, { px, phase, tilt, scan, mark, colors, ground, core, glow })` draws one frame (for tests,
  exports and custom loops). `qrHoloModel(text, { mark, markSize })` gives the geometry.
- `qrMatrix(text, { ecl })` now takes `ecl`: 'L', 'M' (default), 'Q' or 'H'.
