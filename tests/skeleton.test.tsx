// Skeleton is new in maia-ui (15 Dec 2026).
// Tests: the narrowing widths and their clamps, the line count, hidden versus announced, the contrast and, and the still path.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Skeleton, skeletonWidths } from '../src/components/Skeleton';

const css = readFileSync(`${import.meta.dir}/../src/styles/skeleton.css`, 'utf8');
const widths = (h: string) => [...h.matchAll(/class="skeleton-line"[^>]*style="width:([\d.]+)%"/g)].map((m) => m[1]);

describe('skeletonWidths', () => {
  test('steps down by 14 points from 88%', () => {
    expect(skeletonWidths(3)).toEqual([88, 74, 60]);
    expect(skeletonWidths(1)).toEqual([88]);
  });
  test('never goes below the minimum, however many rows', () => {
    const w = skeletonWidths(10);
    expect(w.length).toBe(10);
    expect(Math.min(...w)).toBe(30);
    expect(skeletonWidths(6, 50)).toEqual([88, 74, 60, 50, 50, 50]);
  });
  test('clamps odd row counts', () => {
    expect(skeletonWidths(0).length).toBe(1);
    expect(skeletonWidths(-4).length).toBe(1);
    expect(skeletonWidths(2.6).length).toBe(3);
    expect(skeletonWidths(1000).length).toBe(50);
    expect(skeletonWidths(NaN).length).toBe(3);
  });
});

describe('Skeleton', () => {
  test('draws three lines by default, each narrower than the last', () => {
    expect(widths(renderToStaticMarkup(<Skeleton />))).toEqual(['88', '74', '60']);
  });
  test('rows sets the number of lines', () => {
    expect(widths(renderToStaticMarkup(<Skeleton rows={5} />)).length).toBe(5);
  });
  test('is hidden from assistive tech without a label', () => {
    const h = renderToStaticMarkup(<Skeleton />);
    expect(h).toMatch(/^<div class="skeleton" aria-hidden="true">/);
    expect(h).not.toContain('role="status"');
  });
  test('with a label it is a status that speaks that text', () => {
    const h = renderToStaticMarkup(<Skeleton label="Loading files" className="extra" />);
    expect(h).toMatch(/^<div class="skeleton extra" role="status"><span class="visually-hidden">Loading files<\/span>/);
    expect(h.slice(0, h.indexOf('>'))).not.toContain('aria-hidden');
    expect(h).not.toContain('aria-busy');
    expect(h).toContain('class="skeleton-line" aria-hidden="true"');
  });
  test('maia tokens and the holo shimmer; still under reduced motion, Calm and Performance', () => {
    expect(css).toContain('var(--hairline-soft');
    expect(css).toContain('var(--viviv-ecto');
    expect(css).not.toMatch(/--bg-\d/);
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .skeleton .skeleton-line, .skeleton .skeleton-line::after { animation: none; } }');
    for (const q of ['[data-motion="reduce"]', '[data-calm="on"]', '[data-performance="on"]']) expect(css).toContain(q);
    expect(css).toContain('@media (prefers-contrast: more)');
  });
});
