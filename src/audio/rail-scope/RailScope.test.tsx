// RailScope: placing samples, the rail's colour and text, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { railText, railTone, railY } from './RailScope';

describe('placing', () => {
  test('0 in the middle, ±1 at the amp share of the half height, held inside the box', () => {
    expect(railY(0, 100)).toBe(50);
    expect(railY(1, 100)).toBeCloseTo(50 - 42, 9);
    expect(railY(-1, 100)).toBeCloseTo(50 + 42, 9);
    expect(railY(9, 100)).toBe(0);
    expect(railY(-9, 100)).toBe(100);
    expect(railY(Number.NaN, 100)).toBe(50);
  });
});

describe('the rail', () => {
  test('ok, then warn, then error as it sags', () => {
    expect(railTone(1)).toBe('ok');
    expect(railTone(0.6)).toBe('warn');
    expect(railTone(0.35)).toBe('error');
  });
  test('as volts on a nominal cell, one decimal', () => {
    expect(railText(1)).toBe('rail 9.0 V');
    expect(railText(0.5)).toBe('rail 4.5 V');
    expect(railText(0.8, 12)).toBe('rail 9.6 V');
    expect(railText(3)).toBe('rail 9.0 V');
  });
});

describe('markup', () => {
  test('a box with a named canvas, exported from the library', () => {
    const html = renderToStaticMarkup(<ui.RailScope label="Scope: output against the rails" frame={{ left: [0, 1, 0, -1] }} rail={0.7} />);
    expect(html).toContain('class="rail-scope"');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Scope: output against the rails"');
  });
});
