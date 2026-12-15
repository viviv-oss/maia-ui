// AudioDrop (new in maia-ui): peaks, lengths, which files are songs, and the slots' markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { AUDIO_ACCEPT, AudioDrop, isAudioFile, peaksFromMinMax, peaksOf, songLength } from '../src/index';

const noop = () => {};

describe('audio helpers', () => {
  test('peaksOf takes the loudest sample of every channel in each slice', () => {
    expect(peaksOf([[0, 0.5, -0.9, 0.1], [0.2, 0, 0, -0.3]], 2)).toEqual([0.5, 0.9]);
    expect(peaksOf([[0.1, -2]], 4)).toEqual([0.1, 1]); // never more points than samples; clipped to 1
    expect(peaksOf([], 10)).toEqual([]);
  });
  test('peaksFromMinMax folds a server’s min and max', () => {
    expect(peaksFromMinMax([-0.8, -0.1], [0.2, 0.4])).toEqual([0.8, 0.4]);
  });
  test('songLength is a clock', () => {
    expect(songLength(221)).toBe('3:41');
    expect(songLength(5.4)).toBe('0:05');
    expect(songLength(3725)).toBe('1:02:05');
    expect(songLength(undefined)).toBe('–:––');
  });
  test('isAudioFile goes by name or type', () => {
    expect(isAudioFile({ name: 'a.FLAC' })).toBe(true);
    expect(isAudioFile({ name: 'take', type: 'audio/mpeg' })).toBe(true);
    expect(isAudioFile({ name: 'cover.png', type: 'image/png' })).toBe(false);
    expect(AUDIO_ACCEPT).toContain('.aiff');
  });
});

describe('AudioDrop markup', () => {
  test('four slots: filled ones show name, length and a waveform; empty ones are file inputs', () => {
    const h = renderToStaticMarkup(
      <AudioDrop label="Sounds" slots={4} onFiles={noop} onRemove={noop} onMove={noop} actions={(it) => <button type="button">Play {it.name}</button>}
        items={[{ id: 'a', name: 'one.wav', duration: 221, peaks: [0.2, 0.8] }, { id: 'b', name: 'two.flac', status: 'reading' }]} />,
    );
    for (const x of ['role="group"', 'aria-label="Sounds"', 'Slot 1: one.wav, 3:41.', 'Alt and an arrow key move it.', 'audio-drop-wave', 'Reading…', 'aria-label="Remove two.flac"', 'data-state="reading"', 'Play one.wav']) expect(h).toContain(x);
    expect(h.match(/type="file"/g)?.length).toBe(2);
    expect(h).toContain('multiple=""'); // two slots left: choose several
    expect(h).toContain('draggable="true"');
  });
  test('one slot: no numbers, one file at a time, an error shows its note', () => {
    const empty = renderToStaticMarkup(<AudioDrop label="Deck A" slots={1} items={[]} onFiles={noop} onRemove={noop} emptyLabel="Drop a song on this deck" />);
    expect(empty).toContain('data-single="true"');
    expect(empty).not.toContain('audio-drop-num');
    expect(empty).not.toContain('multiple');
    expect(empty).toContain('Drop a song on this deck');
    const bad = renderToStaticMarkup(<AudioDrop label="Deck A" slots={1} items={[{ id: 'x', name: 'x.mp3', status: 'error', note: 'Could not read it' }]} onFiles={noop} onRemove={noop} />);
    expect(bad).toContain('data-state="error"');
    expect(bad).toContain('Could not read it');
    expect(bad).toContain('draggable="false"');
  });
});
