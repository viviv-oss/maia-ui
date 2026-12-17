# DecayView

New in maia-ui, 16 Dec 2026, first for cavac (the Viviv FX reverb and delay). What you'll hear after one hit: level
envelopes on one time axis (an echo's repeats, a reverb's tail), in dB, with a key and a slow playhead.

```tsx
<DecayView label="After one hit: repeats every 375 ms and a 2.5 s tail" span={4}
  series={[{ id: 'echo', label: 'Echo', hue: vivivHue(0), values: echo }, { id: 'verb', label: 'Verb', hue: vivivHue(2), values: verb }]} />
```

- **Why:** a reverb and delay is easiest to set by seeing where the repeats land and how long the tail rings, together.
  The app works the envelopes out (from its own settings, or measured); the view only draws them.
- **Props:** `label` (read out in full), `series` (`{ id, label, hue, values }`, values linear 0..1 evenly over the
  span), `span` (seconds), `height` (140), `floorDb` (-60), `compact` (no dB labels, no key), `playhead` (on).
- **Helpers:** `decayX`, `decayY` and `decayTicks`, the scale, for apps that draw over it.
- **Accessibility:** one `img` named `label`; the key is decoration (the label says it all). Reduce Motion stills the
  playhead.
- **Tokens:** `--hairline-soft` (grid, border), `--ink-dim` (labels), `--surface-section`, `--radius-field`,
  `--decay-head` (the playhead, default faint white), `--font`.
