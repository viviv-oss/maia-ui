// OrbitField: layout, polar <-> point, flicks, rings, snapping, draw modes, colours, words, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  OrbitField, OrbitTray, fieldLayout, fieldPoint, fieldPolar, flickSpeed, orbitFieldMode, orbitFieldWords, ringIndexAt, snapAngle, spectrumAt,
  type OrbitFieldWell,
} from '../src/index';

const WELL: OrbitFieldWell = { hole: 0.1, rings: [{ outer: 1, gates: [0, 0.25, 0.5, 0.75] }, { outer: 0.5, gates: [0, 0.2, 0.4, 0.6, 0.8], label: '5:4' }] };

describe('layout and coordinates', () => {
  test('one well is centred and fits; two sit side by side', () => {
    const one = fieldLayout(400, 300, 1);
    expect(one.cx).toEqual([200]);
    expect(one.cy).toBe(150);
    expect(one.radius).toBeLessThanOrEqual(150);
    const two = fieldLayout(800, 300, 2);
    expect(two.cx).toEqual([200, 600]);
  });

  test('polar and point invert; 0 turns is up, a quarter is right (clockwise)', () => {
    const l = fieldLayout(400, 400, 1);
    const up = fieldPoint(0, 1, 0, l);
    expect(up.x).toBeCloseTo(200, 9);
    expect(up.y).toBeCloseTo(200 - l.radius, 9);
    const right = fieldPoint(0, 0.5, 0.25, l);
    expect(right.x).toBeCloseTo(200 + l.radius / 2, 9);
    for (const [r, th] of [[0.3, 0.1], [0.9, 0.6], [0.5, 0.99]] as const) {
      const p = fieldPoint(0, r, th, l), q = fieldPolar(p.x, p.y, l);
      expect(q.r).toBeCloseTo(r, 9);
      expect(q.theta).toBeCloseTo(th, 9);
    }
    const l2 = fieldLayout(800, 300, 2);
    expect(fieldPolar(650, 150, l2).well).toBe(1);
  });

  test('flick: a quarter turn clockwise in 100 ms is 2.5 turns a second; a still release is zero', () => {
    const l = fieldLayout(400, 400, 1);
    const a = fieldPoint(0, 0.8, 0, l), b = fieldPoint(0, 0.8, 0.25, l);
    const f = flickSpeed([{ ...a, t: 0 }, { ...b, t: 100 }], l);
    expect(f.spin).toBeCloseTo(2.5, 6);
    expect(f.fall).toBeCloseTo(0, 6);
    const back = flickSpeed([{ ...b, t: 0 }, { ...a, t: 100 }], l);
    expect(back.spin).toBeCloseTo(-2.5, 6);
    const wrap = flickSpeed([{ ...fieldPoint(0, 0.8, 0.95, l), t: 0 }, { ...fieldPoint(0, 0.8, 0.05, l), t: 100 }], l);
    expect(wrap.spin).toBeCloseTo(1, 6);
    const inward = flickSpeed([{ ...fieldPoint(0, 0.8, 0.1, l), t: 0 }, { ...fieldPoint(0, 0.4, 0.1, l), t: 200 }], l);
    expect(inward.fall).toBeCloseTo(2, 6);
    expect(flickSpeed([{ ...a, t: 0 }], l)).toEqual({ spin: 0, fall: 0 });
  });

  test('rings, snapping', () => {
    expect(ringIndexAt(WELL, 0.9)).toBe(0);
    expect(ringIndexAt(WELL, 0.3)).toBe(1);
    expect(ringIndexAt(WELL, 0.05)).toBe(-1);
    expect(ringIndexAt(WELL, 1.2)).toBe(-1);
    expect(snapAngle(0.26, 4)).toBe(0.25);
    expect(snapAngle(0.97, 8)).toBe(0);
  });
});

describe('modes and colours', () => {
  const base = { live: true, visible: true, hidden: false, reduceMotion: false, calm: false, performance: false };
  test('30 fps with trails; Performance and Reduce Motion are plain dots at 6; resting draws once', () => {
    expect(orbitFieldMode(base)).toEqual({ fps: 30, trails: true, glow: true, plain: false });
    expect(orbitFieldMode({ ...base, performance: true })).toEqual({ fps: 6, trails: false, glow: false, plain: true });
    expect(orbitFieldMode({ ...base, reduceMotion: true }).plain).toBe(true);
    expect(orbitFieldMode({ ...base, calm: true }).trails).toBe(false);
    expect(orbitFieldMode({ ...base, live: false }).fps).toBe(0);
    expect(orbitFieldMode({ ...base, hidden: true }).fps).toBe(0);
  });
  test('spectrum', () => {
    expect(spectrumAt(['#000000', '#ffffff'], 0)).toEqual([0, 0, 0]);
    expect(spectrumAt(['#000000', '#ffffff'], 0.5)).toEqual([128, 128, 128]);
    expect(spectrumAt(['#f00'], 0.3)).toEqual([255, 0, 0]);
  });
});

describe('markup', () => {
  test('the field is a named image with its words and caption', () => {
    const html = renderToStaticMarkup(<OrbitField label="The well" wells={[WELL]} bodies={() => []} live={false} caption="7/8 · locked" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('The well.');
    expect(html).toContain('5:4');
    expect(html).toContain('7/8 · locked</figcaption>');
    expect(orbitFieldWords([WELL], [{ id: 'a', well: 0, r: 0.25, theta: 0, label: 'coin' }])).toContain('coin at 75% depth');
  });
  test('the tray is a listbox of draggable tokens; the armed one is selected', () => {
    const html = renderToStaticMarkup(<OrbitTray label="Engines" tokens={[{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }]} armed="b" />);
    expect(html).toContain('role="listbox"');
    expect((html.match(/draggable="true"/g) ?? []).length).toBe(2);
    expect(html).toMatch(/aria-selected="true"[^>]*data-armed/);
  });
});
