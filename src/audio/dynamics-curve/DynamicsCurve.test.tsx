// DynamicsCurve: placing levels in the box, sampling a curve, sizes, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { DYNAMICS_SIZES, DynamicsCurve, clampDynamicsSize, dynamicsPoint, sampleDynamics } from './DynamicsCurve';

describe('placing and sampling', () => {
  test('input across, output up, the floor at the bottom left, 0 dBFS at the top right, held at the edges', () => {
    expect(dynamicsPoint(-60, -60, 120)).toEqual({ x: 0, y: 120 });
    expect(dynamicsPoint(0, 0, 120)).toEqual({ x: 120, y: 0 });
    expect(dynamicsPoint(-30, -30, 120)).toEqual({ x: 60, y: 60 });
    expect(dynamicsPoint(6, -90, 120)).toEqual({ x: 120, y: 120 });
  });
  test('a curve is sampled from the floor to 0 dB, a bad output read as the input', () => {
    const comp = (x: number) => (x > -20 ? -20 + (x + 20) / 4 : x);
    const pts = sampleDynamics(comp, 6);
    expect(pts).toHaveLength(7);
    expect(pts[0]).toEqual([-60, -60]);
    expect(pts[6]).toEqual([0, -15]);
    expect(sampleDynamics(() => Number.NaN, 2)).toEqual([[-60, -60], [-30, -30], [0, 0]]);
  });
  test('sizes are held to 64..240', () => {
    expect(clampDynamicsSize(10)).toBe(DYNAMICS_SIZES.min);
    expect(clampDynamicsSize(1000)).toBe(DYNAMICS_SIZES.max);
    expect(clampDynamicsSize(Number.NaN)).toBe(DYNAMICS_SIZES.default);
  });
});

describe('markup', () => {
  test('a named picture at its size, exported from the index', () => {
    const html = renderToStaticMarkup(<DynamicsCurve label="Curve: 4 to 1 from -18 dB" curve={(x) => x} size={96} />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Curve: 4 to 1 from -18 dB"');
    expect(html).toContain('width:96px');
    expect(ui.DynamicsCurve).toBe(DynamicsCurve);
  });
});
