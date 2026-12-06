// maia-ui tests for TiltCard: the lean toward the pointer, the spring that brings it back, and the markup contract.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const rect = { left: 100, top: 50, width: 200, height: 100 };

describe('tiltFromPoint', () => {
  test('centre is flat and 0.5, 0.5', () => {
    expect(ui.tiltFromPoint(rect, 200, 100, 10)).toEqual({ x: 0.5, y: 0.5, rx: 0, ry: 0 });
  });
  test('leans toward the corner the pointer is on, up to max', () => {
    const tr = ui.tiltFromPoint(rect, 300, 50, 10);
    expect(tr).toEqual({ x: 1, y: 0, rx: 10, ry: 10 });
    const bl = ui.tiltFromPoint(rect, 100, 150, 10);
    expect(bl).toEqual({ x: 0, y: 1, rx: -10, ry: -10 });
  });
  test('clamps outside the rect and survives a zero-size rect', () => {
    expect(ui.tiltFromPoint(rect, 900, -40, 8)).toEqual({ x: 1, y: 0, rx: 8, ry: 8 });
    const z = ui.tiltFromPoint({ left: 0, top: 0, width: 0, height: 0 }, 0, 0);
    expect(Number.isFinite(z.rx) && Number.isFinite(z.ry)).toBe(true);
  });
});

describe('springStep', () => {
  test('settles on the target, overshooting a little on the way (springy return)', () => {
    let s: ui.Spring = { v: 12, vel: 0 };
    let min = Infinity;
    for (let i = 0; i < 120; i++) { s = ui.springStep(s, 0, 1 / 60); min = Math.min(min, s.v); }
    expect(min).toBeLessThan(0); // overshot
    expect(min).toBeGreaterThan(-4); // but not wildly
    expect(Math.abs(s.v)).toBeLessThan(0.01);
    expect(ui.springsSettled([s], [0])).toBe(true);
  });
  test('a long frame (tab in the background) cannot blow it up', () => {
    const s = ui.springStep({ v: 10, vel: 0 }, 0, 5);
    expect(Math.abs(s.v)).toBeLessThan(10);
  });
});

describe('TiltCard markup', () => {
  test('decorative by default: hidden from assistive tech, flat, inactive', () => {
    const out = renderToStaticMarkup(<ui.TiltCard><span>x</span></ui.TiltCard>);
    expect(out).toContain('class="tilt"');
    expect(out).toContain('aria-hidden="true"');
    expect(out).toContain('data-tilt-active="false"');
    expect(out).toContain('<div class="tilt-card"><span>x</span></div>');
  });
  test('a label makes it an image; reduced motion and disabled are marked for CSS', () => {
    const out = renderToStaticMarkup(<ui.TiltCard label="Card" reducedMotion disabled className="mine"><i /></ui.TiltCard>);
    expect(out).toContain('role="img"');
    expect(out).toContain('aria-label="Card"');
    expect(out).toContain('class="tilt is-still is-disabled mine"');
    expect(out).not.toContain('aria-hidden');
  });
});
