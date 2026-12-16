// BatteryCell: the level colours, the geometry (fill and rail, both ways up) and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { batteryGeometry, batteryLevel } from './BatteryCell';

describe('levels', () => {
  test('full above half, low above a fifth, flat under', () => {
    expect(batteryLevel(1)).toBe('full');
    expect(batteryLevel(0.51)).toBe('full');
    expect(batteryLevel(0.5)).toBe('low');
    expect(batteryLevel(0.21)).toBe('low');
    expect(batteryLevel(0.2)).toBe('flat');
  });
});

describe('geometry', () => {
  test('upright: the fill rises from the bottom; the rail sits at its share of the inner height', () => {
    const g = batteryGeometry(0.5, 0.25, 84, 30, false);
    expect(g.fill.y + g.fill.h).toBeCloseTo(g.inner.y + g.inner.h, 9);
    expect(g.fill.h).toBeCloseTo(g.inner.h / 2, 9);
    expect(g.railAt).toBeCloseTo(g.inner.y + g.inner.h * 0.75, 9);
  });
  test('lying down: the fill grows from the left', () => {
    const g = batteryGeometry(0.8, 0.8, 60, 16, true);
    expect(g.fill.x).toBe(g.inner.x);
    expect(g.fill.w).toBeCloseTo(g.inner.w * 0.8, 9);
    expect(g.railAt).toBeCloseTo(g.inner.x + g.inner.w * 0.8, 9);
  });
  test('the rail never shows above the charge; bad numbers read as empty', () => {
    expect(batteryGeometry(0.4, 1, 84, 30, true).railAt).toBeCloseTo(batteryGeometry(0.4, 0.4, 84, 30, true).railAt, 9);
    expect(batteryGeometry(Number.NaN, 0.5, 84, 30, false).fill.h).toBe(0);
  });
});

describe('markup', () => {
  test('a named image, its level, exported from the library', () => {
    const html = renderToStaticMarkup(<ui.BatteryCell charge={0.3} rail={0.2} />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Battery 30 %, rail 20 %"');
    expect(html).toContain('data-level="low"');
    expect(html).toContain('class="battery-cell battery-cell-glow"');
  });
  test('lying down swaps the box', () => {
    const html = renderToStaticMarkup(<ui.BatteryCell charge={1} rail={1} flat length={60} thickness={16} glow={false} label="Supply" />);
    expect(html).toContain('width="60"');
    expect(html).toContain('height="16"');
    expect(html).toContain('aria-label="Supply"');
  });
});
