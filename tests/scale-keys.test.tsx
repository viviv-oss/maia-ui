// ScaleKeys (new in maia-ui): the layout, the names, what a screen reader hears, and the marks on the keys.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ScaleKeys, keyLabel, keyName, pcOf, scaleKeyLayout, whiteCount } from '../src/components/ScaleKeys';

describe('ScaleKeys', () => {
  test('names and pitch classes', () => {
    expect(keyName(60)).toBe('C4');
    expect(keyName(57)).toBe('A3');
    expect(keyName(61)).toBe('C♯4');
    expect(pcOf(-1)).toBe(11);
  });
  test('an octave has seven white keys and five black ones between them', () => {
    const k = scaleKeyLayout(60, 71);
    expect(k).toHaveLength(12);
    expect(whiteCount(k)).toBe(7);
    const cs = k.find((x) => x.pitch === 61)!;
    expect(cs.black).toBe(true);
    expect(cs.x).toBeCloseTo(0.7);
    expect(k.find((x) => x.pitch === 71)!.x).toBe(6);
  });
  test('labels say the marks in order', () => {
    expect(keyLabel(57, { held: true, inScale: true, tonic: false, chord: true })).toBe('A3, in scale, chord tone, held');
    expect(keyLabel(57, { held: false, inScale: true, tonic: true, chord: false })).toBe('A3, tonic');
    expect(keyLabel(58, { held: false, inScale: false, tonic: false, chord: false })).toBe('A♯3');
  });
  test('renders a labelled group of key buttons with the marks', () => {
    const h = renderToStaticMarkup(<ScaleKeys label="Jam keys" low={57} high={69} held={new Set([60])} scale={[9, 11, 0, 2, 4, 5, 7]} tonic={9} chord={[9, 0, 4]} />);
    expect(h).toContain('role="group"');
    expect(h).toContain('aria-label="Jam keys"');
    expect(h).toContain('aria-label="C4, in scale, chord tone, held"');
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain('aria-label="A3, tonic, chord tone"');
    expect((h.match(/<button/g) ?? []).length).toBe(13);
    expect(h).toContain('data-tonic="true"');
    expect(h).toContain('--sk-whites:8');
  });
  test('names every scale note when asked', () => {
    const h = renderToStaticMarkup(<ScaleKeys low={60} high={71} held={new Set()} scale={[0, 2, 4]} names="scale" />);
    expect(h).toContain('>D4<');
    expect(h).not.toContain('>F4<');
  });
});
