// OrbitView: orbitPoint (x/z/y to pixels), orbitWords, and the view's markup (role, name, caption).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { OrbitView, orbitPoint, orbitRoom, orbitWords, type OrbitDot } from '../src/index';

describe('orbitPoint', () => {
  test('the centre is the middle of the view', () => {
    const p = orbitPoint({ x: 0, z: 0 }, 120);
    expect(p.x).toBe(60);
    expect(p.y).toBe(60);
  });

  test('front is up, back is down, left is left', () => {
    const room = orbitRoom(120);
    expect(orbitPoint({ x: 0, z: -1 }, 120)).toMatchObject({ x: 60, y: 60 - room });
    expect(orbitPoint({ x: 0, z: 1 }, 120)).toMatchObject({ x: 60, y: 60 + room });
    expect(orbitPoint({ x: -1, z: 0 }, 120)).toMatchObject({ x: 60 - room, y: 60 });
  });

  test('clamps past the edges and to the room circle', () => {
    const room = orbitRoom(200);
    expect(orbitPoint({ x: 5, z: 0 }, 200)).toMatchObject({ x: 100 + room, y: 100 });
    const corner = orbitPoint({ x: 1, z: 1 }, 200);
    expect(Math.hypot(corner.x - 100, corner.y - 100)).toBeCloseTo(room, 6);
    expect(orbitPoint({ x: Number.NaN, z: 0 }, 200).x).toBe(100);
    // the largest dot still fits inside the view
    const top = orbitPoint({ x: 0, z: -1, y: 1 }, 120);
    expect(top.y - top.r).toBeGreaterThanOrEqual(0);
  });

  test('height grows and brightens the dot, clamped', () => {
    const low = orbitPoint({ x: 0, z: 0, y: -1 }, 120);
    const mid = orbitPoint({ x: 0, z: 0 }, 120);
    const high = orbitPoint({ x: 0, z: 0, y: 3 }, 120);
    expect(low.r).toBeLessThan(mid.r);
    expect(mid.r).toBeLessThan(high.r);
    expect(high.alpha).toBe(1);
    expect(low.alpha).toBeCloseTo(0.4, 6);
    expect(high).toEqual(orbitPoint({ x: 0, z: 0, y: 1 }, 120));
  });
});

describe('OrbitView', () => {
  const dots: OrbitDot[] = [
    { id: 'a', label: 'lead', x: -0.8, z: -0.6 },
    { id: 'b', label: 'pad', x: 0.7, z: 0.9, y: 0.8 },
    { id: 'c', label: 'bass', x: 0, z: 0.1 },
  ];

  test('orbitWords names the side, the depth and the height', () => {
    expect(dots.map(orbitWords)).toEqual(['lead left front', 'pad right back above', 'bass centre']);
  });

  test('is a labelled image listing the dots, with the caption under it', () => {
    const out = renderToStaticMarkup(<OrbitView label="Space" dots={() => dots} still caption="Equal-power fallback: CPU high" />);
    expect(out).toContain('role="img"');
    expect(out).toContain('aria-label="Space: lead left front, pad right back above, bass centre"');
    expect(out).toContain('<figcaption class="orbit-caption">Equal-power fallback: CPU high</figcaption>');
    expect(out).toContain('--orbit-size:120px');
  });

  test('says when there are no voices; no caption by default', () => {
    const out = renderToStaticMarkup(<OrbitView label="Space" dots={() => []} size={80} />);
    expect(out).toContain('aria-label="Space: no voices"');
    expect(out).not.toContain('figcaption');
    expect(out).toContain('width="80"');
  });
});
