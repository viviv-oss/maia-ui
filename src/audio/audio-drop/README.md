# AudioDrop

New in maia-ui, 14 Dec 2026, from the design pass `ozo-audio-drop` (look C, Slots). It gives you numbered slots for your
own songs. An empty slot takes a drop, or a click, Enter or Space to choose. A filled slot shows the song's name, its
length and its waveform.

```tsx
<AudioDrop label="Sounds" slots={4} items={items} onFiles={(files, at) => add(files, at)} onRemove={remove} onMove={move} />
<AudioDrop label="Deck A, your song" slots={1} items={song ? [song] : []} onFiles={([f]) => load(f)} onRemove={clear} />
```

- **The host keeps the songs.** `items` are the filled slots, in order: `{ id, name, duration?, peaks?, status?, note? }`.
  `onFiles(files, at)` gets only songs (WAV, AIFF, MP3, M4A or FLAC), and never more than fit: a drop on a filled slot
  replaces that one song, and the free slots take the rest. `at` is the slot that was dropped on.
  `onRejected(files, why)` gets what was left out: `'type'` for files that aren't songs, `'full'` for songs that didn't
  fit. A file dropped anywhere on the control, even in a gap or while disabled, never opens in the browser.
- **Waveforms come from the browser.** `decodeAudioFile(file)` decodes in an `OfflineAudioContext`, so nothing is sent
  anywhere and nothing plays. It returns `{ buffer, duration, peaks }`. Pass `{ context }` to decode at a player's sample
  rate, so the buffer can be played as is. A host with a server can pass peaks it already has:
  `peaksFromPairs(peaks)` for ozo's `/api/peaks` (`[lo, hi, …]`), or `peaksFromMinMax(min, max)`. Decoding holds the
  whole song in memory, so for long files on a server, use the server's peaks.
- **AIFF:** only Safari decodes it in the browser. In other browsers an AIFF shows the error note unless the host reads it
  on a server. The default hint says so.
- **While a song is read**, a slot with `status: 'reading'` (or no peaks yet) says "Reading…" over a flat line. With
  `status: 'error'` it shows `note` in the error colour.
- **Reorder** with `onMove`: drag a filled slot onto another slot of the same control, or press Alt and an arrow key.
  Delete or Backspace on a focused slot removes the song. Leave `onMove` out and songs stay where they are.
- **Keyboard and screen readers:** the slots are a list, and each filled slot names its song and length. A hidden hint
  tells screen readers the keys, and leaves them out while the control is disabled. Focus stays on a moved song. After a
  removal, focus goes to the slot that took its place, or to that empty slot's chooser. A polite live region says
  "Moved … to slot 3" or "Removed …".
- **Nothing moves.** There is no animation, so Reduce Motion has nothing to stop. Every slot is at least 84 px high, and
  its remove button is a normal `IconButton`.
- **`actions(item, index)`** puts extra buttons on a filled slot, before Remove: a Play button, for example.
- **Other helpers:** `AudioWave` draws peaks in `currentColor` (the slot uses `--accent`). `songLength(s)` gives "3:41".
  `isAudioFile` and `AUDIO_ACCEPT` are exported too.

For any other kind of file, use `Dropzone`.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--audio-drop-slot-hover`: default `rgba(255, 255, 255, 0.04)`.
- `--audio-drop-slot-full`: default `rgba(255, 255, 255, 0.02)`.
