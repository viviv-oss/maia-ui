// FilterCurve: the axes and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { filterFreqs, filterX, filterY } from './FilterCurve';

describe('axes', () => {
  test('log frequency across, held at the ends', () => {
    expect(filterX(20, 300)).toBe(0);
    expect(filterX(20000, 300)).toBeCloseTo(300, 9);
    expect(filterX(Math.sqrt(20 * 20000), 300)).toBeCloseTo(150, 9);
    expect(filterX(5, 300)).toBe(0);
    expect(filterX(0, 300)).toBe(0);
    expect(filterX(1e6, 300)).toBe(300);
  });
  test('dB up from bottom to top, held; non-finite at the bottom', () => {
    expect(filterY(12, 60)).toBe(0);
    expect(filterY(-48, 60)).toBe(60);
    expect(filterY(0, 60)).toBeCloseTo(12, 9);
    expect(filterY(40, 60)).toBe(0);
    expect(filterY(-Infinity, 60)).toBe(60);
  });
  test('the frequencies are even on the log axis, ends included', () => {
    const f = filterFreqs(4, 10, 10000);
    expect(f[0]).toBeCloseTo(10, 9);
    expect(f[1]).toBeCloseTo(100, 9);
    expect(f[3]).toBeCloseTo(10000, 6);
    expect(filterFreqs(1)).toHaveLength(2);
  });
});

describe('markup', () => {
  test('a box with a named canvas, exported from the library', () => {
    const html = renderToStaticMarkup(<ui.FilterCurve label="Ladder Low Pass 24 dB at 2 kHz" lines={[{ db: () => 0 }]} />);
    expect(html).toContain('class="filter-curve"');
    expect(html).toContain('aria-label="Ladder Low Pass 24 dB at 2 kHz"');
  });
});
