// HarmonicsEditor: the shape series, the Nyquist index and label, and the markup (which side is drawn, the ghost,
// dimmed bars). It imports from './HarmonicsEditor' directly, so it runs before src/index.ts exports it.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { HARMONIC_SHAPES, HarmonicsEditor, firstPastNyquist, harmonicsLabel } from './HarmonicsEditor';

describe('the shapes', () => {
  test('sine is the fundamental alone; saw is 1/k; square only odd partials; triangle odd at 1/k²', () => {
    expect(HARMONIC_SHAPES.Sine(4)).toEqual([1, 0, 0, 0]);
    expect(HARMONIC_SHAPES.Saw(4)).toEqual([1, 1 / 2, 1 / 3, 1 / 4]);
    expect(HARMONIC_SHAPES.Square(4)).toEqual([1, 0, 1 / 3, 0]);
    expect(HARMONIC_SHAPES.Triangle(4)).toEqual([1, 0, 1 / 9, 0]);
  });
  test('as many partials as asked for', () => {
    expect(HARMONIC_SHAPES.Saw(32)).toHaveLength(32);
  });
});

describe('Nyquist', () => {
  test('the first partial at or above half the sample rate', () => {
    expect(firstPastNyquist(2000, 48000)).toBe(11); // partial 12 = 24 kHz
    expect(firstPastNyquist(1900, 48000)).toBe(12); // partial 13 = 24.7 kHz
    expect(firstPastNyquist(0, 48000)).toBe(Infinity);
  });
  test('the label warns only when a sounding partial would pass it', () => {
    expect(harmonicsLabel('a', 32)).toBe('Spectrum A');
    expect(harmonicsLabel('b', 32, 32, 11)).toBe('Spectrum B · partials 12 and up pass Nyquist on the top note');
    expect(harmonicsLabel('a', 32, 8, 11)).toBe('Spectrum A');
    expect(harmonicsLabel('a', 32, undefined, 40)).toBe('Spectrum A');
  });
});

describe('HarmonicsEditor', () => {
  const a = [1, 0.5, 0.25, 0], b = [0, 0, 1, 1];
  test('the side being edited is drawn, the other is the ghost, and bars past the count are dimmed', () => {
    const html = renderToStaticMarkup(<HarmonicsEditor a={a} b={b} side="b" count={3} onChange={() => {}} onSideChange={() => {}} />);
    expect(html).toContain('class="harmonics-editor"');
    expect(html).toContain('aria-label="Spectrum B"');
    expect(html).toContain('aria-label="Partial 4"');
    expect(html).toContain('aria-valuenow="1"');
    expect(html.match(/bar-draw-ghost/g)).toHaveLength(4);
    expect(html.match(/data-dim="true"/g)).toHaveLength(1);
    expect(html).toContain('role="radiogroup" aria-label="Draw spectrum"');
    for (const s of ['Sine', 'Saw', 'Square', 'Triangle']) expect(html).toContain(`>${s}</button>`);
  });
  test('the Nyquist note shows in the label and the bar row', () => {
    const html = renderToStaticMarkup(<HarmonicsEditor a={a} b={b} side="a" nyquistFrom={2} morph={0.4} onChange={() => {}} />);
    expect(html).toContain('aria-label="Spectrum A · partials 3 and up pass Nyquist on the top note"');
    expect(html).toContain('class="harmonics-editor-nyquist">partials 3 and up pass Nyquist on the top note.<');
    expect(html).toContain('Morph 40% toward B.');
  });
  test('read-only without onChange: no shape buttons, no switch without onSideChange', () => {
    const html = renderToStaticMarkup(<HarmonicsEditor a={a} b={b} side="a" />);
    expect(html).not.toContain('<button');
    expect(html).not.toContain('radiogroup');
    expect(html).toContain('aria-readonly="true"');
  });
});
