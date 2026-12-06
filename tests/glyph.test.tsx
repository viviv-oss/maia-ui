// maia-ui tests for GlyphMark: the optical stroke, detail dropping at small sizes, the three looks, Reduce Motion.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const PARTS: ui.GlyphPart[] = [
  { el: 'circle', a: { cx: 24, cy: 24, r: 10 } },
  { el: 'path', a: { d: 'M8 24 H40' }, dim: 0.5 },
  { el: 'circle', a: { cx: 24, cy: 24, r: 2 }, fill: true },
  { el: 'line', a: { x1: 24, y1: 6, x2: 24, y2: 10 }, detail: true },
];

describe('glyphStrokePx', () => {
  test('grows slowly with size and stays readable at 16 px', () => {
    const at = [16, 22, 32, 64].map(ui.glyphStrokePx);
    expect(at[0]).toBeGreaterThanOrEqual(1.4);
    for (let i = 1; i < at.length; i++) expect(at[i]!).toBeGreaterThan(at[i - 1]!);
    expect(at[3]).toBeLessThan(2.6);
  });
  test('never collapses on tiny sizes', () => {
    expect(ui.glyphStrokePx(0)).toBe(ui.glyphStrokePx(8));
  });
});

describe('glyphVisibleParts', () => {
  test('drops detail below 24 px and keeps it from 24 px', () => {
    expect(ui.glyphVisibleParts(PARTS, 16)).toHaveLength(3);
    expect(ui.glyphVisibleParts(PARTS, 22)).toHaveLength(3);
    expect(ui.glyphVisibleParts(PARTS, 32)).toHaveLength(4);
  });
  test('detail can be forced either way, and the threshold moved', () => {
    expect(ui.glyphVisibleParts(PARTS, 16, true)).toHaveLength(4);
    expect(ui.glyphVisibleParts(PARTS, 64, false)).toHaveLength(3);
    expect(ui.glyphVisibleParts(PARTS, 16, undefined, 12)).toHaveLength(4);
  });
});

describe('GlyphMark', () => {
  test('line: one tint, decorative without a label, named with one', () => {
    const html = renderToStaticMarkup(<ui.GlyphMark parts={PARTS} size={22} tint="#abcdef" />);
    expect(html).toContain('width="22"');
    expect(html).toContain('data-look="line"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('stroke="#abcdef"');
    expect(html).not.toContain('y1="6"'); // detail dropped at 22 px
    const named = renderToStaticMarkup(<ui.GlyphMark parts={PARTS} label="FM synth" />);
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="FM synth"');
  });
  test('duo: tinted bodies under closed shapes, back layers in the ink', () => {
    const html = renderToStaticMarkup(<ui.GlyphMark parts={PARTS} size={32} look="duo" tint="#abcdef" ink="#123456" />);
    expect(html).toContain('fill="#abcdef" stroke="none" opacity="0.3"');
    expect(html).toContain('stroke="#123456"');
  });
  test('hub: a ring and a well around the glyph; it turns only when spinning and motion is allowed', () => {
    const still = renderToStaticMarkup(<ui.GlyphMark parts={PARTS} look="hub" spin reducedMotion />);
    expect(still).toContain('data-look="hub"');
    expect(still).not.toContain('animateTransform');
    expect(still).not.toContain('data-spin');
    const live = renderToStaticMarkup(<ui.GlyphMark parts={PARTS} look="hub" spin reducedMotion={false} />);
    expect(live).toContain('animateTransform');
    expect(live).toContain('data-spin');
    const idle = renderToStaticMarkup(<ui.GlyphMark parts={PARTS} look="hub" reducedMotion={false} />);
    expect(idle).not.toContain('animateTransform');
  });
  test('maia-ui carries no colour of its own: the default tint is currentColor', () => {
    expect(renderToStaticMarkup(<ui.GlyphMark parts={PARTS} />)).toContain('stroke="currentColor"');
  });
});

describe('TrackHeader icon', () => {
  test('draws a decorative icon before the name', () => {
    const html = renderToStaticMarkup(<ui.TrackHeader label="Bass" detail="wubuw" icon={<ui.GlyphMark parts={PARTS} size={16} />} />);
    expect(html).toContain('data-icon=""');
    expect(html).toContain('class="th-icon" aria-hidden="true"');
    expect(renderToStaticMarkup(<ui.TrackHeader label="Bass" />)).not.toContain('th-icon');
  });
});
