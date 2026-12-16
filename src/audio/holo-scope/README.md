# HoloScope and HoloClip

Ported 15 Dec 2026 from ozo (`modules/instruments/Scope.tsx` and `holo-scope.css` @ ozo 02061b9), where every
instrument's output card and the break builder wear it. The **ozo ports** folder in the gallery.

ozo's Holo dress for `OutputScope` and `ClipView`. The viviv spectrum (cyan, violet, pink, gold) sweeps the trace as a
thin-film sheen over a near-black ground, with a soft glow, a faint perspective floor and scanlines. The caption is the
same spectrum in small capitals.

```tsx
<HoloScope label="Output" live={playing} sources={() => [engine.analyser]} height={180} />   // a big one: every view
<HoloScope label="robor output" live={previewing} sources={() => [a]} height={56} readout={false} />   // a card preview
<HoloClip label="The break" channels={[left]} markers={slices} regions={regions} />
```

- They take every `OutputScope` and `ClipView` prop except `palette`, which is the Holo one (`HOLO_SCOPE`, `HOLO_CLIP`,
  both exported).
- A scope under 80 px tall (a card's preview) offers wave and spectrum and no caption; a taller one offers every view
  and shows its label in the corner, as ozo's do.
- The drawing is OutputScope's and ClipView's: 30 fps at most, only while live and on screen, Reduce Motion, Calm and
  Performance mode (Performance drops the glow and the floor).
- The colours are this control's own tokens in `holo-scope.css` (`--os-*`, `--cv-*`), so a brand can restyle them.
