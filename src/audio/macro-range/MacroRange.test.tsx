// MacroRange: the shaping maths a page and its plugin share, the span and nearest end, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { MACRO_CURVES, MacroRange, macroCurve, macroMap, macroNearestEnd, macroSpan } from './MacroRange';

describe('curves', () => {
  test('every curve runs from 0 to 1 and never leaves it', () => {
    for (const { value } of MACRO_CURVES) {
      expect(macroCurve(value, 0)).toBe(0);
      expect(macroCurve(value, 1)).toBe(1);
      for (let i = 0; i <= 20; i++) {
        const y = macroCurve(value, i / 20);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(1);
      }
    }
  });
  test('the shapes: linear, ease in slow, ease out fast, S both, at the middle', () => {
    expect(macroCurve('linear', 0.5)).toBe(0.5);
    expect(macroCurve('easeIn', 0.5)).toBe(0.25);
    expect(macroCurve('easeOut', 0.5)).toBe(0.75);
    expect(macroCurve('s', 0.5)).toBe(0.5);
    expect(macroCurve('s', 0.25)).toBeLessThan(0.25);
  });
  test('out of range and not a number are held', () => {
    expect(macroCurve('linear', 2)).toBe(1);
    expect(macroCurve('easeIn', -1)).toBe(0);
    expect(macroCurve('linear', Number.NaN)).toBe(0);
  });
});

describe('mapping', () => {
  test('From at 0, To at 1, between along the curve', () => {
    expect(macroMap(0.2, 0.8, 'linear', 0)).toBeCloseTo(0.2, 12);
    expect(macroMap(0.2, 0.8, 'linear', 1)).toBeCloseTo(0.8, 12);
    expect(macroMap(0.2, 0.8, 'linear', 0.5)).toBeCloseTo(0.5, 12);
    expect(macroMap(0, 1, 'easeIn', 0.5)).toBeCloseTo(0.25, 12);
  });
  test('To below From inverts it', () => {
    expect(macroMap(0.9, 0.1, 'linear', 0)).toBeCloseTo(0.9, 12);
    expect(macroMap(0.9, 0.1, 'linear', 1)).toBeCloseTo(0.1, 12);
    expect(macroMap(0.9, 0.1, 'linear', 0.25)).toBeCloseTo(0.7, 12);
  });
  test('the span and its direction', () => {
    expect(macroSpan(0.2, 0.7)).toEqual({ lo: 0.2, hi: 0.7, inverted: false });
    expect(macroSpan(0.7, 0.2)).toEqual({ lo: 0.2, hi: 0.7, inverted: true });
    expect(macroSpan(-1, 3)).toEqual({ lo: 0, hi: 1, inverted: false });
  });
  test('a press takes the nearer end, To on a tie', () => {
    expect(macroNearestEnd(0.1, 0.2, 0.8)).toBe('from');
    expect(macroNearestEnd(0.7, 0.2, 0.8)).toBe('to');
    expect(macroNearestEnd(0.5, 0.5, 0.5)).toBe('to');
  });
});

describe('markup', () => {
  test('two slider ends with their values spoken, the span and the dot', () => {
    const html = renderToStaticMarkup(<MacroRange label="Drive to Low Drive" from={0.2} to={0.8} value={0.5} color="red" onChange={() => {}} />);
    expect(html).toContain('aria-label="Drive to Low Drive: From"');
    expect(html).toContain('aria-label="Drive to Low Drive: To"');
    expect(html).toContain('aria-valuetext="20 %"');
    expect(html).toContain('aria-valuetext="80 %"');
    expect(html).toContain('macro-range-now');
    expect(html).toContain('--macro-hue:red');
    expect(html).not.toContain('data-readonly');
  });
  test('read-only without onChange, inverted marked, no dot without a value, fill width', () => {
    const html = renderToStaticMarkup(<MacroRange label="Air" from={0.8} to={0.3} width="fill" format={(x) => `${x}`} />);
    expect(html).toContain('data-readonly');
    expect(html).toContain('data-inverted');
    expect(html).toContain('data-down');
    expect(html).toContain('data-fill');
    expect(html).toContain('aria-readonly="true"');
    expect(html).not.toContain('macro-range-now');
  });
  test('exported from the package', () => {
    expect(ui.MacroRange).toBe(MacroRange);
    expect(ui.macroMap).toBe(macroMap);
  });
});
