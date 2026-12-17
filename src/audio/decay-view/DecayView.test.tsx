// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// maia-ui tests for DecayView's scale and markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

describe('DecayView scale', () => {
  test('0 dB at the top, the floor at the bottom, clamped', () => {
    expect(ui.decayY(1, 140)).toBe(10);
    expect(ui.decayY(0.001, 140, -60)).toBe(124);
    expect(ui.decayY(0, 140)).toBe(124);
    expect(ui.decayY(4, 140)).toBe(10);
    expect(ui.decayY(0.1, 140, -40)).toBeCloseTo(10 + 0.5 * 114, 9);
  });
  test('seconds across, padded at both ends', () => {
    expect(ui.decayX(0, 4, 416)).toBe(8);
    expect(ui.decayX(4, 4, 416)).toBe(408);
  });
  test('second marks thin out on long spans', () => {
    expect(ui.decayTicks(3)).toEqual([0, 1, 2, 3]);
    expect(ui.decayTicks(10)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(ui.decayTicks(20)).toEqual([0, 5, 10, 15, 20]);
  });
});

describe('DecayView markup', () => {
  const series = [{ id: 'e', label: 'Echo', hue: 'red', values: [1, 0.5, 0.25] }, { id: 'v', label: 'Verb', hue: 'blue', values: [0, 0.6, 0.1] }];
  test('a named image and a key', () => {
    const html = renderToStaticMarkup(<ui.DecayView label="After one hit: two repeats" series={series} span={2} />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="After one hit: two repeats"');
    expect(html).toContain('>Echo<');
    expect(html).toContain('>Verb<');
  });
  test('compact drops the key', () => {
    const html = renderToStaticMarkup(<ui.DecayView label="x" series={series} span={2} compact />);
    expect(html).not.toContain('decay-view-key');
  });
});
