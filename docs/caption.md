# Caption

**Caption** is a subtitle over a picture: the line a scene, a demo or a tour tells. Soft glass with a thin spectrum
edge on top, numbers with units set in small mono chips, and the words drifting in one after another. Picked in a
design pass of three looks (holo gallery captions, 15 Dec 2026: "Holo edge, word by word").

```tsx
<Caption text="Every set starts with the same 21.2 KB first load." />
<Caption text={line} shown={fade} reveal="whole" />
<CaptionOptions />   // in a page's settings, next to the comfort settings
```

- `text`: the line. Numbers with a unit (`KB`, `MB`, `ms`, `fps`, `Hz`, `kHz`, `dB`, `dBFS`, `%`) are set apart
  (`captionParts`) and read out in words (`captionSpoken`: "21.2 kilobytes").
- `shown`: 0..1, for a host that fades it in and out. `reveal`: `'words'` (default) or `'whole'`.
- `larger`, `solid`: override the kept options for one caption.
- **Kept options:** `CaptionOptions` draws two toggles, Larger captions and Solid caption backing. They are saved per
  machine under `maia:captions` (`captionPrefs`, `useCaptionPrefs`, `createCaptionStore`), like the comfort settings,
  and other tabs follow. Captions are always on; these only change how they look.
- **Placing it:** the host puts it above its own controls and keeps it clear of them at every size (a fixed bottom
  that follows the control bar's top, say). Give it at least `captionReadMs(text)` on screen before the scene moves
  on, hold it while paused, and let people step back.

**Accessibility**
- **Contrast:** the text sits on its own backing (`rgba(9, 9, 11, 0.9)`, or solid `rgb(9, 9, 11)`), so it reads over
  any picture: over pure white the glass still gives about 14.7:1 for the ink and 7:1 or more for the number colour.
  Tests check 4.5:1 for the ink, the default accent and common brand number colours, glass and solid.
- **Size:** rem sizes, so it follows the reader's text size and browser zoom; the larger option is 1.6rem.
- **Motion:** the word-by-word reveal is decoration. Reduced motion, Calm and Performance mode (and the OS setting)
  show it whole at once, with no blur or movement. No flashing.
- **Screen readers:** `role="status"`, `aria-live="polite"`, `aria-atomic="true"`; a hidden span carries the spoken
  line once, and the drawn words are `aria-hidden`, so the reveal is never read word by word.
- **Never colour alone:** numbers differ by shape too (mono, in a chip).
- Reduce transparency gives the solid backing; higher contrast a stronger border; forced colours the system ones.

**Tokens:** `--caption-edge` (the top edge, a gradient; default accent to accent-2), `--caption-edge-width` (default 1px, 1.5px on 2x screens: a fine line, kept crisp), `--caption-num` (number colour,
default `--accent`), `--caption-backing`, `--caption-solid`. Brand colours stay in the page: set `--caption-edge` and
`--caption-num` there. Dark only.

Made 15 Dec 2026 for the holo gallery's litil captions and viviv.io, by Claude Code.
