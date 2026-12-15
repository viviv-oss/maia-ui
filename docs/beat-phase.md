# BeatPhase

New in maia-ui, 14 Dec 2026 (made for ozo dj's tempo sync). A deck's tempo and where its beats are, at a glance: the
BPM, one cell per beat of the bar, and a small needle for how far it is from the deck it follows.

```tsx
<BeatPhase label="Deck B beat" bpm={124.2} phase={frame.bar} offset={frame.offset} master={false} note="Tempo unsure" />
```

- `phase`: 0 to 1 through the bar. The cell of the beat sounding is lit; the first (the downbeat) has an outline and
  lights `--live`. `null` (no beat grid) lights none.
- `offset`: how far behind the other deck, in beats, −0.5 to 0.5 (+ is behind, drawn right of centre). Within 2% of a
  beat the needle is `--live`; further out, `--warn`. `null` leaves the track empty and dim.
- `bpm` shows as "124.2 BPM", or "No tempo". `master` adds a Master tag. `note` adds one short line under it.
- `beats` sets the cells a bar (default 4).
- It has no animation: the app passes a new phase each frame, and under Reduce Motion it passes fewer.
- Read out as one image: "Deck B beat: 124.2 BPM, beat 3 of 4, 5% of a beat behind". It never announces itself.
- Pure helpers: `bpmLabel`, `beatOffsetLabel` ("In time", "12% of a beat behind") and `beatOf` (which beat, from 0).
- Brand-neutral: no app words beyond Master.
