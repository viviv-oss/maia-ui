// GainHistory: the pure numbers (levels to heights and back, the reduction's depth, the readout, the ring) and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { GainHistory, GainRing, grDepth, grText, historyDb, historyY, thresholdHit } from './GainHistory';

describe('placing', () => {
  test('0 dBFS at the top, the floor at the bottom, held at both; silence at the bottom', () => {
    expect(historyY(0, 180)).toBe(0);
    expect(historyY(-60, 180)).toBe(180);
    expect(historyY(-30, 180)).toBe(90);
    expect(historyY(6, 180)).toBe(0);
    expect(historyY(-90, 180)).toBe(180);
    expect(historyY(-Infinity, 180)).toBe(180);
    expect(historyY(-24, 100, -48)).toBe(50);
  });
  test('a height reads back as its level, in tenths', () => {
    expect(historyDb(90, 180)).toBe(-30);
    expect(historyDb(0, 180)).toBe(-0);
    expect(historyDb(500, 180)).toBe(-60);
    for (const d of [-3.5, -18, -41.2]) expect(historyDb(historyY(d, 240), 240)).toBeCloseTo(d, 1);
  });
  test('the reduction hangs from the top on the same scale', () => {
    expect(grDepth(0, 180)).toBe(0);
    expect(grDepth(-2, 180)).toBe(0);
    expect(grDepth(12, 180)).toBe(36);
    expect(grDepth(200, 180)).toBe(180);
  });
  test('the threshold grabs within 10 px of its line', () => {
    expect(thresholdHit(54, -18, 180)).toBe(true);
    expect(thresholdHit(64, -18, 180)).toBe(true);
    expect(thresholdHit(70, -18, 180)).toBe(false);
  });
});

describe('the readout and the ring', () => {
  test('a reduction reads with a minus; none reads 0.0 dB', () => {
    expect(grText(4.24)).toBe('−4.2 dB');
    expect(grText(0)).toBe('0.0 dB');
    expect(grText(0.04)).toBe('0.0 dB');
    expect(grText(Number.NaN)).toBe('0.0 dB');
  });
  test('the ring keeps the newest frames, oldest first', () => {
    const r = new GainRing(3);
    expect(r.frames()).toEqual([]);
    for (let i = 1; i <= 5; i++) r.push({ inDb: -i, outDb: -i, grDb: i });
    expect(r.length).toBe(3);
    expect(r.frames().map((f) => f.grDb)).toEqual([3, 4, 5]);
  });
});

describe('markup', () => {
  test('a picture with a name, the readout, and a threshold slider only when it can be dragged', () => {
    const still = renderToStaticMarkup(<GainHistory label="Gain reduction history" sample={() => null} threshold={-18} />);
    expect(still).toContain('aria-label="Gain reduction history"');
    expect(still).toContain('role="img"');
    expect(still).not.toContain('role="slider"');
    const drag = renderToStaticMarkup(<GainHistory label="GR" sample={() => null} threshold={-18} onThreshold={() => {}} width={400} height={200} />);
    expect(drag).toContain('role="slider"');
    expect(drag).toContain('aria-valuenow="-18"');
    expect(drag).toContain('-18.0 dB');
    expect(drag).toContain('width:400px');
  });
  test('exported from the index', () => {
    expect(ui.GainHistory).toBe(GainHistory);
    expect(ui.grText).toBe(grText);
  });
});
