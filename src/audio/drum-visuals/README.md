# DrumVisuals

Ported 15 Dec 2026 from ozo (`modules/tumut/visuals.tsx`, with what it needed from `model.ts`, `hitShape.ts` and
`tumut.css` @ ozo 02061b9), where a drum machine draws its kit with them. The **ozo ports** folder in the gallery.

Four views of a drum or percussion kit, each drawn only from the numbers it is given (nothing is a fixed picture). They
are pure: no store, no engine, no audio. Every handle is a keyboard control with a name and its value.

| View | What it shows |
| --- | --- |
| `TailSpark` | One voice's tail on its lane: length is the decay, fill follows tone, a flat top is drive, the hook is tune (and punch). |
| `DrumStage` | The stereo stage: across is pan, toward the front is louder, size is decay, ring is drive, the tick is tune. |
| `HitAnatomy` | One hit's real wave (samples you render), the drive ceiling, a pitch strip, the tone band and pan, each with a handle. |
| `WeightRuler` | One row per step: a bar for how much is happening, the onset tick pushed late by swing, split ticks for ratchets. |

```tsx
<TailSpark label="Kick" decay={0.45} tone={0.4} drive={0.2} tune={-2} punch={0.6} onDecayChange={(s) => set('kick', 'decay', s)} />
<DrumStage voices={[{ id: 'kick', label: 'Kick', short: 'BD', pan: 0, level: 0.9, decay: 0.45 }]} selected={sel}
  onSelect={setSel} onChange={(id, key, v) => set(id, key, v)} onOpen={openControls} lit={sounding} hits={counts} />
<HitAnatomy label="Kick" samples={render(kick)} sampleRate={16000} values={kick} extraLabel="Click" onChange={(k, v) => set('kick', k, v)} />
<WeightRuler steps={stepWeights(lanes, 16)} swing={0.58} rowH={26} />
```

## Values and ranges

A voice's sound is `DrumVoiceSound`: `tune` (semitones), `decay` (seconds to -60 dB), `tone`, `level`, `drive` (0..1),
`pan` (-1 left to 1 right) and optional `punch` and `extra` (a voice's own extra, such as a kick's click or a snare's
snap). `DRUM_RANGES` holds each control's range and unit (decay moves on a log curve); pass `ranges` to any view to
change one. Values come back through the callbacks already snapped to the step and kept in range; the views never hold
state, so the parent stores them.

Helpers, all pure: `toUnit`, `fromUnit`, `nudgeValue`, `formatDrum` ("+3.0 st", "380 ms", "20L", "70 %"),
`swingShare`, `stepWeights` (lanes of steps at levels 0..4 to weights), `heaviestSteps`, `hitEnvelope`.

## Props

- **TailSpark:** `label`, `decay`, `tone`, `drive`, `tune`, `punch?`, `onDecayChange?` (given, the tail's end is a decay
  slider), `ranges?`, `w = 150`, `h = 26`.
- **DrumStage:** `voices` (`{ id, label, short?, pan, level, decay, drive?, tune?, colour? }`), `selected?`, `onSelect?`,
  `onChange?(id, 'pan' | 'level' | 'decay' | 'drive' | 'tune', value)`, `onOpen?` (Enter or double-click), `lit?` (voices
  sounding now), `hits?` (play counts), `reduced?`, `ranges?`, `w = 820`, `h = 300`.
- **HitAnatomy:** `label`, `samples` (one rendered hit, mono, -1..1, drawn at true loudness), `sampleRate`, `values`,
  `extraLabel = 'Extra'`, `onChange?(key, value)` (without it the handles are read-only sliders), `ranges?`,
  `bins = 220`, `w = 620`, `h = 340`.
- **WeightRuler:** `steps` (`{ weight, ratchet? }[]`), `swing` (0.5 straight to 0.75), `rowH = 32`, `headH = 0`, `w = 120`.

## Keys and pointer

- Hit Anatomy and the tail: each handle is a `role="slider"` named with its value. Arrows nudge a twentieth (Shift: a
  hundredth), Home and End go to the ends. Tab order: tune, punch, extra, tone, drive, decay, pan, level.
- The stage: each voice is a focusable group named with its pan, level, tune and decay. Arrows move it (Shift for fine),
  T and Shift+T tune by a semitone, D and Shift+D decay, Enter opens it. Drag moves it; Shift-drag tunes, Alt-drag drives,
  dragging its rim sets decay. Focusing a voice selects it.
- Focus draws a designed ring (`--focus`), never the browser outline.

## Motion

Reduce Motion (the OS setting, the comfort setting, or `reduced`) stops the stage's flash on `lit` voices and shows each
voice's `hits` count under it instead. Nothing else moves on its own.

## Tokens

Its own, in `drum-visuals.css`, set on `.dv-tail`, `.dv-stage`, `.dv-anatomy` and `.dv-ruler`: `--dv-glow` (the wave,
tails and handles), `--dv-drive` (the drive ceiling and late steps), `--dv-pitch` (the pitch strip, tune tick, tone band
and ratchet splits), `--dv-floor`, `--dv-knob`, `--dv-wave`, `--dv-handle`, `--dv-weight`, `--dv-band`. A stage voice's
`colour` sets `--dv-voice` on its token. Global tokens read: `--ink`, `--ink-dim`, `--hairline`, `--hairline-soft`,
`--focus`.
