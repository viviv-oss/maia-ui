// OrbitView: orbitRoom's margin, orbitPoint's scaling with size, orbitWords' thresholds, and the figure's markup.
// (The basic placement, clamping and labels are in tests/orbit.test.tsx.)
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

describe('orbitRoom', () => {
  test('keeps a margin of 8% of the view, at least 6 px', () => {
    expect(ui.orbitRoom(120)).toBeCloseTo(60 - 9.6, 6);
    expect(ui.orbitRoom(200)).toBe(84);
    expect(ui.orbitRoom(40)).toBe(14); // 8% would be 3.2 px: the 6 px floor holds
  });
});

describe('orbitPoint', () => {
  test('a resting dot is 0.7 opaque and sized by the view, at least 2.5 px', () => {
    const p = ui.orbitPoint({ x: 0, z: 0 }, 200);
    expect(p).toMatchObject({ x: 100, y: 100, alpha: 0.7 });
    expect(p.r).toBeCloseTo(7, 6);
    expect(ui.orbitPoint({ x: 0, z: 0 }, 40).r).toBe(2.5);
  });

  test('the right back corner is pulled onto the circle at 45 degrees', () => {
    const room = ui.orbitRoom(200);
    const p = ui.orbitPoint({ x: 1, z: 1 }, 200);
    expect(p.x - 100).toBeCloseTo(room / Math.SQRT2, 6);
    expect(p.y - 100).toBeCloseTo(room / Math.SQRT2, 6);
  });

  test('a point inside the circle is not pulled in', () => {
    const room = ui.orbitRoom(120);
    expect(ui.orbitPoint({ x: 0.5, z: -0.5 }, 120)).toMatchObject({ x: 60 + room / 2, y: 60 - room / 2 });
  });
});

describe('orbitWords', () => {
  const at = (x: number, z: number, y?: number) => ui.orbitWords({ id: 'v', label: 'voice', x, z, y });
  test('a quarter either side of the middle still counts as centre', () => {
    expect(at(0.25, -0.25)).toBe('voice centre');
    expect(at(0.26, 0)).toBe('voice right');
    expect(at(0, -0.26)).toBe('voice front');
  });
  test('height past a half reads above or below; out of range is clamped', () => {
    expect(at(0, 0, 0.5)).toBe('voice centre');
    expect(at(0, 0, -0.6)).toBe('voice centre below');
    expect(at(-9, 9, 9)).toBe('voice left back above');
  });
});

describe('OrbitView markup', () => {
  test('a figure holding one canvas image, its size set as --orbit-size', () => {
    const out = renderToStaticMarkup(<ui.OrbitView label="Voices" dots={() => [{ id: 'a', label: 'lead', x: 1, z: 0 }]} size={64} still />);
    expect(out.startsWith('<figure class="orbit-view" style="--orbit-size:64px">')).toBe(true);
    expect(out).toContain('<canvas class="orbit-canvas" role="img" aria-label="Voices: lead right" width="64" height="64">');
  });
});
