// TransferCurve: the pure numbers (reading a curve, sampling it, placing a point, sizes) and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { TRANSFER_SIZES, TransferCurve, clampTransferSize, sampleTransfer, transferAt, transferPoint, transferSquash } from './TransferCurve';

describe('reading a curve', () => {
  test('a function is called as is; a bad output reads 0', () => {
    expect(transferAt(Math.tanh, 0.5)).toBeCloseTo(Math.tanh(0.5), 12);
    expect(transferAt(() => Number.NaN, 0.3)).toBe(0);
  });
  test('samples are read from -span to +span with straight lines between, held at the ends', () => {
    const line = [-2, 0, 2];  // y = 2x over -1..1
    expect(transferAt(line, 0)).toBe(0);
    expect(transferAt(line, 0.5)).toBeCloseTo(1, 12);
    expect(transferAt(line, -0.25)).toBeCloseTo(-0.5, 12);
    expect(transferAt(line, 3)).toBe(2);
    expect(transferAt(line, -3)).toBe(-2);
    expect(transferAt([0, 1.2], 1.2, 1.2)).toBeCloseTo(1.2, 12);
    expect(transferAt([], 0.4)).toBe(0);
    expect(transferAt([0.7], 0.4)).toBe(0.7);
  });
  test('sampling covers -span..+span evenly, ends included', () => {
    const pts = sampleTransfer((x) => x, 5, 1.2);
    expect(pts.map(([x]) => x)).toEqual([-1.2, -0.6, 0, 0.6, 1.2].map((v) => expect.closeTo(v, 12)) as unknown as number[]);
    expect(pts.every(([x, y]) => Math.abs(x - y) < 1e-12)).toBe(true);
    expect(sampleTransfer(Math.tanh, 1)).toHaveLength(2);
  });
  test('squash: 1 untouched, under 1 when the curve clips back', () => {
    expect(transferSquash((x) => x, 0.8)).toBeCloseTo(1, 12);
    expect(transferSquash(Math.tanh, 1)).toBeLessThan(0.8);
    expect(transferSquash(Math.tanh, 0)).toBe(1);
  });
});

describe('placing', () => {
  test('input across, output up, the centre in the middle, held at the edges', () => {
    expect(transferPoint(0, 0, 58)).toEqual({ x: 29, y: 29 });
    expect(transferPoint(1, 1, 100)).toEqual({ x: 100, y: 0 });
    expect(transferPoint(-1, -1, 100)).toEqual({ x: 0, y: 100 });
    expect(transferPoint(5, -5, 100)).toEqual({ x: 100, y: 100 });
    expect(transferPoint(0.6, 0, 100, 1.2)).toEqual({ x: 75, y: 50 });
  });
  test('sizes are kept between 40 and 168', () => {
    expect(clampTransferSize(10)).toBe(TRANSFER_SIZES.min);
    expect(clampTransferSize(400)).toBe(TRANSFER_SIZES.max);
    expect(clampTransferSize(Number.NaN)).toBe(TRANSFER_SIZES.default);
    expect(clampTransferSize(57.6)).toBe(58);
  });
});

describe('markup', () => {
  test('a named image at its size, in the band hue, exported from the library', () => {
    const html = renderToStaticMarkup(<ui.TransferCurve label="Top band clipper: Diode Si" curve={Math.tanh} point={0.4} size={40} color="#a99bff" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Top band clipper: Diode Si"');
    expect(html).toContain('width:40px');
    expect(html).toContain('--transfer-curve-hue:#a99bff');
    expect(html).toContain('class="transfer-curve"');
  });
  test('a size out of range is drawn at the nearest one', () => {
    const html = renderToStaticMarkup(<TransferCurve label="x" curve={[-1, 0, 1]} size={500} point={() => null} className="mine" />);
    expect(html).toContain('width:168px');
    expect(html).toContain('class="transfer-curve mine"');
  });
});
