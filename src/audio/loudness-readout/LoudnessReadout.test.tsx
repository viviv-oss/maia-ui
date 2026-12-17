// LoudnessReadout: the words, the scale, the target distance, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { LoudnessReadout, lufsPos, lufsText, targetText } from './LoudnessReadout';

describe('words', () => {
  test('one decimal; a dash when there is nothing to read', () => {
    expect(lufsText(-14.24)).toBe('-14.2');
    expect(lufsText(-Infinity)).toBe('–');
    expect(lufsText(-80)).toBe('–');
    expect(lufsText(Number.NaN)).toBe('–');
  });
  test('the scale clamps; nothing to read sits at 0', () => {
    expect(lufsPos(-18, -36, 0)).toBe(0.5);
    expect(lufsPos(5)).toBe(1);
    expect(lufsPos(-Infinity)).toBe(0);
  });
  test('against the target', () => {
    expect(targetText(-13.2, -14)).toBe('+0.8 LU');
    expect(targetText(-16.1, -14)).toBe('-2.1 LU');
    expect(targetText(-14.1, -14)).toBe('on target');
    expect(targetText(-Infinity, -14)).toBe('');
    expect(targetText(-14)).toBe('');
  });
});

describe('markup', () => {
  test('three loudnesses, the peak, warm when over the ceiling, reset only when wired', () => {
    const html = renderToStaticMarkup(<LoudnessReadout momentary={-12} shortTerm={-13.5} integrated={-14} truePeak={-0.6} ceiling={-1} target={-14} onReset={() => {}} />);
    for (const t of ['Momentary', 'Short-Term', 'Integrated', 'True Peak', '-13.5', '-14.0', 'on target', 'data-over', 'role="meter"', 'Reset the integrated']) expect(html).toContain(t);
    const calm = renderToStaticMarkup(<LoudnessReadout momentary={-Infinity} shortTerm={-Infinity} integrated={-Infinity} truePeak={-3} ceiling={-1} />);
    expect(calm).not.toContain('data-over');
    expect(calm).not.toContain('loudness-readout-mark');
    expect(calm).not.toContain('Reset the integrated');
  });
  test('exported from the package', () => {
    expect(ui.LoudnessReadout).toBe(LoudnessReadout);
    expect(ui.targetText).toBe(targetText);
  });
});
