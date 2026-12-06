// maia-ui tests for ResponseGraph's maths and markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const S: ui.GraphScale = { width: 1000, height: 400, minHz: 20, maxHz: 20000, range: 18 };

describe('ResponseGraph scale', () => {
  test('log frequency round-trips and puts decades evenly apart', () => {
    for (const hz of [20, 100, 1000, 12345, 20000]) expect(ui.xToFreq(ui.freqToX(hz, S), S)).toBeCloseTo(hz, 6);
    expect(ui.freqToX(200, S) - ui.freqToX(20, S)).toBeCloseTo(ui.freqToX(2000, S) - ui.freqToX(200, S), 6);
    expect(ui.xToFreq(-50, S)).toBe(20);
  });
  test('dB: 0 in the middle, +-range at the edges, clamped', () => {
    expect(ui.dbToY(0, S)).toBe(200);
    expect(ui.dbToY(18, S)).toBe(0);
    expect(ui.yToDb(400, S)).toBe(-18);
    expect(ui.yToDb(-100, S)).toBe(18);
    expect(ui.yToDb(ui.dbToY(4.5, S), S)).toBeCloseTo(4.5, 9);
  });
  test('grid labels 1-2-5 per decade', () => {
    const labels = ui.freqGrid(20, 20000).filter((l) => l.label).map((l) => l.label);
    expect(labels).toEqual(['20', '50', '100', '200', '500', '1k', '2k', '5k', '10k', '20k']);
  });
  test('hit test picks the nearest node in reach, or none', () => {
    const nodes = [{ id: 1, freq: 100, gain: 0 }, { id: 2, freq: 110, gain: 6 }];
    expect(ui.hitNode(nodes, ui.freqToX(100, S), ui.dbToY(0, S) + 3, S)).toBe(1);
    expect(ui.hitNode(nodes, ui.freqToX(110, S), ui.dbToY(6, S), S)).toBe(2);
    expect(ui.hitNode(nodes, 900, 20, S)).toBeNull();
  });
  test('plain words for numbers', () => {
    expect(ui.formatHz(40)).toBe('40 Hz');
    expect(ui.formatHz(1250)).toBe('1.25 kHz');
    expect(ui.formatHz(12000)).toBe('12 kHz');
    expect(ui.formatDb(3.5)).toBe('+3.5 dB');
    expect(ui.formatDb(-12)).toBe('-12 dB');
    expect(ui.formatDb(0.01)).toBe('0 dB');
    expect(ui.describeNode({ id: 2, label: 'Band 2', freq: 1000, gain: -3, q: 1, dynamic: -2 })).toBe('Band 2: 1 kHz, -3 dB, Q 1.00, moving -2 dB');
  });
});

describe('ResponseGraph markup', () => {
  test('a focusable application canvas with instructions and a live region', () => {
    const html = renderToStaticMarkup(<ui.ResponseGraph label="EQ" freqs={[20, 20000]} nodes={[{ id: 1, freq: 1000, gain: 0 }]} height={200} />);
    expect(html).toContain('role="application"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('height:200px');
    expect(html).toContain('Alt-click');
  });
});
