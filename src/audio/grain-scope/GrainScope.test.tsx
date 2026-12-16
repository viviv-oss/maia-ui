// GrainScope: the grain maths (flat lists, the head, each dot) and the markup it renders.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { GrainScope, grainDot, grainFrameMs, grainsFromFlat, headAt } from './GrainScope';

describe('grain maths', () => {
  test('a flat worklet list becomes grains, four numbers each, a ragged tail dropped', () => {
    expect(grainsFromFlat([0.5, 12, -1, 0.8, 0.25, -3, 0, 0.1, 9])).toEqual([
      { at: 0.5, pitch: 12, pan: -1, level: 0.8 },
      { at: 0.25, pitch: -3, pan: 0, level: 0.1 },
    ]);
  });
  test('the head sits at the position, or from the right edge for a live source, kept inside', () => {
    expect(headAt(0.3)).toBe(0.3);
    expect(headAt(0.3, true)).toBeCloseTo(0.7);
    expect(headAt(1.4)).toBe(1);
    expect(headAt(-1, true)).toBe(1);
  });
  test('a grain sits across by where it reads and up by pitch, clamped to two octaves', () => {
    const mid = grainDot({ at: 0.5, pitch: 0, level: 0 }, 200, 100);
    expect(mid).toEqual({ x: 100, y: 50, r: 1.5, alpha: 0.25 });
    const high = grainDot({ at: 0, pitch: 48, level: 1 }, 200, 100, 2);
    expect(high.y).toBeCloseTo(50 - 42);
    expect(high.r).toBe(10);
    expect(high.alpha).toBe(1);
  });
  test('Reduce Motion slows it to twice a second', () => {
    expect(grainFrameMs(true)).toBe(500);
    expect(grainFrameMs(false)).toBeLessThan(100);
  });
});

describe('GrainScope markup', () => {
  test('a named image around a ScopeFrame of the given height, with the label in the corner', () => {
    const html = renderToStaticMarkup(<GrainScope label="Pad · root C4" position={0.4} height={160} />);
    expect(html).toContain('class="grain-scope"');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Pad · root C4"');
    expect(html).toContain('style="height:160px"');
    expect(html).toContain('<span class="scope-label">Pad · root C4</span>');
  });
  test('140 px by default, and a host class is kept', () => {
    const html = renderToStaticMarkup(<GrainScope label="x" position={0} className="mine" />);
    expect(html).toContain('class="grain-scope mine"');
    expect(html).toContain('height:140px');
  });
  test('its colours are its own tokens on the theme', () => {
    const css = readFileSync(join(import.meta.dir, 'grain-scope.css'), 'utf8');
    expect(css).toContain('--gs-source: var(--ink)');
    expect(css).toContain('--gs-head: var(--accent)');
    expect(css).toContain('--gs-grain: var(--accent)');
  });
});
