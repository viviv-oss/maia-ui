// maia-ui tests for ResponseGraph's maths and markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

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

describe('the selected handle as a popover anchor', () => {
  test('nodeBox is the handle\'s square in viewport pixels, from the canvas box', () => {
    const s = { width: 600, height: 300, minHz: 20, maxHz: 20000, range: 18 };
    const b = ui.nodeBox({ freq: 20, gain: 0 }, { left: 100, top: 50 }, s);
    expect(b).toEqual({ left: 88, top: 188, right: 112, bottom: 212, width: 24, height: 24 });
    const top = ui.nodeBox({ freq: 20000, gain: 18 }, { left: 0, top: 0 }, s, 4);
    expect(top.left).toBe(596);
    expect(top.top).toBe(-4);
  });
  test('popoverPoint is a box with no size', () => {
    expect(ui.popoverPoint(10, 20)).toEqual({ left: 10, top: 20, right: 10, bottom: 20, width: 0, height: 0 });
  });
  test('a popover beside a point grows to its content and keeps inside the viewport', () => {
    const p = ui.placePopover(ui.popoverPoint(790, 590), 100, 160, { width: 800, height: 600 }, { maxHeight: 320, matchWidth: false, prefer: 'below', align: 'start' });
    expect(p.width).toBe(160);
    expect(p.above).toBe(true);
    expect(p.left + p.width).toBeLessThanOrEqual(800 - ui.POPOVER_EDGE);
  });
});

describe('sheen', () => {
  test('the prop is accepted and renders the same accessible graph', () => {
    const html = renderToStaticMarkup(<ui.ResponseGraph label="EQ" freqs={[100, 1000]} nodes={[]} sheen={{ stops: ui.VIVIV_HUES, core: '#d8fbff' }} />);
    expect(html).toContain('EQ');
  });
});

describe('band regions and split handles', () => {
  test('splitRegions cuts the range into n + 1 spans, low to high, kept in range', () => {
    expect(ui.splitRegions([900, 180])).toEqual([{ lo: 20, hi: 180 }, { lo: 180, hi: 900 }, { lo: 900, hi: 20000 }]);
    expect(ui.splitRegions([])).toEqual([{ lo: 20, hi: 20000 }]);
    expect(ui.splitRegions([5, Number.NaN], 20, 20000)).toEqual([{ lo: 20, hi: 20 }, { lo: 20, hi: 20000 }]);
  });
  test('placeNodes puts a following handle at its live place and leaves the rest', () => {
    const nodes = [{ id: 'x0', freq: 220 }, { id: 'x1', freq: 900 }];
    expect(ui.placeNodes(nodes, { x0: 66 })).toEqual([{ id: 'x0', freq: 66 }, { id: 'x1', freq: 900 }]);
    expect(ui.placeNodes(nodes, null)).toBe(nodes);
    expect(ui.placeNodes(nodes, { x1: Number.NaN })[1]!.freq).toBe(900);
  });
  test('a split handle is grabbed anywhere along its guide, a plain one only near its dot', () => {
    const at = ui.freqToX(200, S);
    expect(ui.hitNode([{ id: 's', freq: 200, gain: 0, split: true }], at + 4, 20, S)).toBe('s');
    expect(ui.hitNode([{ id: 'n', freq: 200, gain: 0 }], at + 4, 20, S)).toBeNull();
    expect(ui.hitNode([{ id: 's', freq: 200, gain: 0, split: true }], at + 9, 20, S)).toBeNull();
    // A round handle hit straight on wins over a split's guide passing close by.
    const both = [{ id: 's', freq: 200, gain: 0, split: true }, { id: 'n', freq: 202, gain: 6 }];
    expect(ui.hitNode(both, ui.freqToX(202, S), ui.dbToY(6, S), S)).toBe('n');
  });
  test('a split is spoken by its frequency, and says when it follows', () => {
    expect(ui.describeNode({ id: 'x0', freq: 66, gain: 0, split: true, follows: true, label: 'Split 1' })).toBe('Split 1: 66 Hz, following');
    expect(ui.describeNode({ id: 'x1', freq: 900, gain: 0, split: true })).toBe('Split x1: 900 Hz');
  });
  test('regions and split nodes render the same accessible graph', () => {
    const html = renderToStaticMarkup(<ui.ResponseGraph label="Crossover" freqs={[100, 1000]} regions={[{ lo: 20, hi: 220, color: '#00f0c8', label: 'Low' }]}
      nodes={[{ id: 'x0', freq: 220, gain: 0, split: true, follows: true, tag: 'F' }]} live={() => ({ at: { x0: 70 } })} />);
    expect(html).toContain('Crossover');
  });
});
