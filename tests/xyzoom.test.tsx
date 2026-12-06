// zoomMarks (semantic zoom for XYPad) and the marks' presence, tier and label markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { XYPad, zoomMarks, type ZoomPoint } from '../src/index';

const POINTS: ZoomPoint[] = [
  { id: 'house', label: 'House', x: 0.3, y: 0.5 },
  { id: 'deep', label: 'Deep house', x: 0.25, y: 0.45, parent: 'house' },
  { id: 'tech', label: 'Tech house', x: 0.36, y: 0.55, parent: 'house' },
  { id: 'dnb', label: 'Drum and bass', x: 0.85, y: 0.5 },
  { id: 'liquid', label: 'Liquid', x: 0.8, y: 0.6, parent: 'dnb' },
];
const by = (ms: ReturnType<typeof zoomMarks>, id: string) => ms.find((m) => m.id === id)!;

describe('zoomMarks', () => {
  test('parents always show; children phase in near the cursor and out far from it', () => {
    const far = zoomMarks(POINTS, { x: 0.05, y: 0.95 });
    expect(by(far, 'house').presence).toBe(1);
    expect(by(far, 'dnb').presence).toBe(1);
    expect(by(far, 'deep').presence).toBe(0);
    expect(by(far, 'liquid').presence).toBe(0);
    const near = zoomMarks(POINTS, { x: 0.27, y: 0.47 });
    expect(by(near, 'deep').presence).toBe(1);
    expect(by(near, 'tech').presence).toBeGreaterThan(0.5);
    expect(by(near, 'liquid').presence).toBe(0);
    expect(by(near, 'deep').tier).toBe('child');
    expect(by(near, 'house').tier).toBe('parent');
  });

  test('presence changes smoothly with distance', () => {
    let last = 1;
    for (let x = 0.25; x <= 0.9; x += 0.01) {
      const p = by(zoomMarks(POINTS, { x, y: 0.45 }), 'deep').presence!;
      expect(p).toBeLessThanOrEqual(last + 1e-9);
      expect(last - p).toBeLessThan(0.2);
      last = p;
    }
  });

  test('overlapping labels are hidden, nearest first, and children labels are capped', () => {
    const ms = zoomMarks(POINTS, { x: 0.3, y: 0.5 });
    // House, Deep house and Tech house sit close together: not all three labels fit.
    expect(['house', 'deep', 'tech'].filter((id) => by(ms, id).showLabel).length).toBeLessThan(3);
    expect(by(ms, 'dnb').showLabel).toBe(true);
    const many: ZoomPoint[] = [{ id: 'p', label: 'P', x: 0.5, y: 0.5 }, ...Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, label: 'c', x: 0.1 + i * 0.08, y: 0.2, parent: 'p' }))];
    expect(zoomMarks(many, { x: 0.5, y: 0.2 }, { labels: 3, reach: 1 }).filter((m) => m.tier === 'child' && m.showLabel).length).toBeLessThanOrEqual(3);
  });
});

describe('XYPad marks', () => {
  test('carry presence as a CSS variable, their tier as a class and a hidden label as data-label', () => {
    const out = renderToStaticMarkup(<XYPad label="Genre" x={0.3} y={0.5} display="House" onChange={() => {}}
      marks={[{ id: 'a', label: 'House', x: 0.3, y: 0.5, presence: 1, tier: 'parent' }, { id: 'b', label: 'Deep', x: 0.2, y: 0.4, presence: 0.25, tier: 'child', showLabel: false }]} />);
    expect(out).toContain('class="xy-mark parent"');
    expect(out).toContain('class="xy-mark child" data-label="off"');
    expect(out).toContain('--presence:0.250');
  });
});
