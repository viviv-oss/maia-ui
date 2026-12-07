// ChordReadout and KeyConfidence (new in maia-ui): music signs, what a screen reader hears, the meter's steps.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChordReadout, KeyConfidence, chordSpoken, confidenceStep, musicText } from '../src/components/ChordReadout';

describe('ChordReadout', () => {
  test('sharps and flats become music signs, words stay', () => {
    expect(musicText('Bbm7b5')).toBe('B♭m7♭5');
    expect(musicText('F#')).toBe('F♯');
    expect(musicText('C7#5/G#')).toBe('C7♯5/G♯');
    expect(musicText('Abaug')).toBe('A♭aug');
    expect(musicText('Bdim7')).toBe('Bdim7');
    expect(musicText('Csus4')).toBe('Csus4');
    expect(musicText('D minor')).toBe('D minor');
  });
  test('the spoken line', () => {
    expect(chordSpoken({ chord: 'Dm', notes: ['D', 'F', 'A'], detail: 'minor triad', fit: 'in' })).toBe('Dm, D F A, minor triad, in key');
    expect(chordSpoken({ chord: '' })).toBe('Nothing held');
    expect(chordSpoken({ chord: 'Eb', fit: 'out', fitLabel: 'outside A minor' })).toBe('E♭, outside A minor');
  });
  test('renders a live status with the name big, then the notes and the fit', () => {
    const h = renderToStaticMarkup(<ChordReadout chord="Bbmaj7" notes={['Bb', 'D', 'F', 'A']} detail="major seventh" fit="partly" also={['Dm/Bb']} />);
    expect(h).toContain('role="status"');
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('B♭maj7');
    expect(h).toContain('data-fit="partly"');
    expect(h).toContain('or Dm/B♭');
  });
  test('empty shows the prompt and no line', () => {
    const h = renderToStaticMarkup(<ChordReadout chord="" notes={['D']} empty="Play a chord" />);
    expect(h).toContain('data-empty');
    expect(h).toContain('Play a chord');
    expect(h).not.toContain('cr-line');
  });
});

describe('KeyConfidence', () => {
  test('three steps', () => {
    expect(confidenceStep(0)).toBe(0);
    expect(confidenceStep(0.1)).toBe(1);
    expect(confidenceStep(0.5)).toBe(2);
    expect(confidenceStep(0.9)).toBe(3);
    expect(confidenceStep(Number.NaN)).toBe(0);
  });
  test('names the key and how sure', () => {
    const h = renderToStaticMarkup(<KeyConfidence label="You're in" name="D minor" confidence={0.8} />);
    expect(h).toContain('aria-label="You&#x27;re in D minor, clear"');
    expect(h).toContain('data-step="3"');
    expect((h.match(/data-on/g) ?? []).length).toBe(3);
    expect(renderToStaticMarkup(<KeyConfidence name="" confidence={0.9} />)).toContain('no key yet');
  });
});
