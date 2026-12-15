# BufferWave and TrimView

## BufferWave

A live mini waveform of a rolling look-back buffer: the newest sound on the right, the part of the window not yet
filled left empty, with an optional level meter beside it and a clear "sound off" state.

```tsx
<BufferWave label="Last 8 seconds" capacity={8 * 40} on={listening}
  peaks={() => engine.bufferPeaks()} level={() => engine.peak()} />
```

- `peaks()`: the peaks so far, oldest first (`{ lo, hi, count }`, -1 to 1 per column). Read each time the wave draws,
  so the app hands over its own arrays and nothing is copied per frame.
- `capacity`: columns in the full window (seconds times columns per second). Until the buffer fills, the wave sits
  against the right edge.
- `on`: listening now. Off draws no wave, dims the frame and shows `offText` (default "sound off").
- `level()`: the current peak, 0 to 1, read each frame for the meter (shown in dB from -60). Leave it out for no meter.
- `height` (default 44), `className`, `style`.
- **Accessibility:** the canvas is an image named `label`, or "label: sound off" while off. The meter is hidden from
  screen readers.
- **Motion:** 30 fps; 4 fps under Reduce Motion or Calm visuals; 2 fps in Performance mode, with no glow. Nothing
  while off, hidden or offscreen. It runs on the shared frame loop.
- Colours: `--bw-wave` (else `--live`) for the wave, `--hairline-soft` for the centre line and frame, `--ink-dim` for
  the off text, and `--live`, `--warn`, `--error` for the meter.
- `foldPeaks`, `bufferFps` and `peakDb` are exported.

## TrimView

A stereo clip (left over right) with start, loop and end markers and a fade handle, each draggable. Tune and gain read
out at the top.

```tsx
<TrimView label="Sample" channels={[left, right]} marks={marks} onMarks={setMarks} seconds={2.4}
  tune={-2} gain={1.5} position={() => player.at()} playing={player.playing} />
```

- `marks`: `{ start, loop, end, fade }`, all 0 to 1 of the clip (the fade is a length from the start).
  `onMarks` gets them already put in order: start before loop before end, the fade no longer than half of start to
  end (`clampMarks`).
- `channels`: `[left, right]`; one channel is shown on both rows. `null` shows empty screens.
- `seconds`: the clip's length, so the read-outs show seconds; without it they show percent.
- `tune` (semitones) and `gain` (dB): shown at the top when given.
- `position()` and `playing`: the playhead, passed on to the two ClipViews.
- `height` (default 132), `className`.
- **Keys:** each marker is a slider. Left and Down move it back, Right and Up forward, Shift for big steps
  (5% against 0.5%), Home and End go to the ends.
- **Accessibility:** sliders named "Start marker", "Loop marker", "End marker" and "Fade marker", valued 0 to 100,
  with the time as their text. The two rows are images named "label, left" and "label, right".
- On a narrow screen (under 700 px) the markers get a wider grab area.
- Colours: `--track-4` (start), `--track-2` (loop), `--track-0` (end), `--ink-dim` (fade), `--ink-on-solid` for flag
  text, `--accent` for tune and gain, `--focus-ring-outline` and `--focus-ring` for focus, and the ClipView `--cv-*`
  colours for the wave.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--buffer-ground`: default `rgba(0, 0, 0, 0.32)`.
- `--buffer-trim-shade`: default `rgba(0, 0, 0, 0.55)`.
