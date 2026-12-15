# AudioDrop

New in maia-ui, 14 Dec 2026, from the design pass `ozo-audio-drop` (look C, Slots). It gives you numbered slots for your
own songs. An empty slot takes a drop, or a click, Enter or Space to choose. A filled slot shows the song's name, its
length and its waveform.

```tsx
<AudioDrop label="Sounds" slots={4} items={items} onFiles={(files, at) => add(files, at)} onRemove={remove} onMove={move} />
<AudioDrop label="Deck A, your song" slots={1} items={song ? [song] : []} onFiles={([f]) => load(f)} onRemove={clear} />
```

- **The host keeps the songs.** `items` are the filled slots, in order: `{ id, name, duration?, peaks?, status?, note? }`.
  `onFiles(files, at)` gets only songs (wav, aiff, mp3, m4a, flac, or any `audio/*`), and `onRejected` gets the rest.
  `at` is the slot that was dropped on. A drop on a filled slot is meant to replace that song.
- **Waveforms come from the browser.** `decodeAudioFile(file)` decodes in an `OfflineAudioContext`, so nothing is sent
  anywhere and nothing plays. It returns `{ buffer, duration, peaks }`. Pass `{ context }` to decode at a player's sample
  rate, so the buffer can be played as is. A host with a server can pass peaks it already has
  (`peaksFromMinMax(min, max)` for ozo's `/api/peaks`).
- **While a song is read**, a slot with `status: 'reading'` (or no peaks yet) says "Reading…" over a flat line. With
  `status: 'error'` it shows `note` in the error colour.
- **Reorder** with `onMove`: drag a filled slot onto another, or press Alt and an arrow key. Delete or Backspace on a
  focused slot removes the song. Leave `onMove` out and songs stay where they are.
- **Nothing moves.** There is no animation, so Reduce Motion has nothing to stop. Every slot is at least 84 px high, and
  its remove button is a normal `IconButton`.
- **`actions(item, index)`** puts extra buttons on a filled slot, before Remove: a Play button, for example.
- **Other helpers:** `AudioWave` draws peaks in `currentColor` (the slot uses `--accent`). `songLength(s)` gives "3:41".
  `isAudioFile` and `AUDIO_ACCEPT` are exported too.

For any other kind of file, use `Dropzone`.
