// HoloFoil (new in maia-ui): the modes, the pointer maths, the shader source and the markup contract.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FOIL_FRAG, HoloFoil, foilFromPoint, foilMode, foilTarget } from '../src/index';

const rect = { left: 100, top: 50, width: 200, height: 100 };

describe('foilMode', () => {
  test('off when disabled, whatever else is set', () => {
    expect(foilMode({ enabled: false, reduced: false, performance: false })).toBe('off');
    expect(foilMode({ enabled: false, reduced: true, performance: true })).toBe('off');
  });
  test('one still foil under Reduce Motion or Performance mode', () => {
    expect(foilMode({ enabled: true, reduced: true, performance: false })).toBe('still');
    expect(foilMode({ enabled: true, reduced: false, performance: true })).toBe('still');
  });
  test('live otherwise', () => { expect(foilMode({ enabled: true, reduced: false, performance: false })).toBe('live'); });
});

describe('foilFromPoint', () => {
  test('centre is flat', () => { expect(foilFromPoint(rect, 200, 100, 6)).toEqual({ x: 0.5, y: 0.5, on: 1, rx: 0, ry: 0 }); });
  test('leans toward the corner, up to max, clamped outside', () => {
    expect(foilFromPoint(rect, 300, 50, 6)).toEqual({ x: 1, y: 0, on: 1, rx: 6, ry: 6 });
    expect(foilFromPoint(rect, 9999, -40, 4)).toMatchObject({ x: 1, y: 0, rx: 4, ry: 4 });
  });
  test('survives a zero-size rect', () => {
    const z = foilFromPoint({ left: 0, top: 0, width: 0, height: 0 }, 0, 0);
    expect(Number.isFinite(z.rx) && Number.isFinite(z.x)).toBe(true);
  });
});

describe('foilTarget', () => {
  test('eases to the aim and says when it has settled', () => {
    let p = { x: 0.5, y: 0.5, on: 0, rx: 0, ry: 0 };
    const aim = { x: 1, y: 0, on: 1, rx: 6, ry: 6 };
    let settled = false, steps = 0;
    while (!settled && steps < 200) { const n = foilTarget(p, aim); p = n.p; settled = n.settled; steps++; }
    expect(settled).toBe(true);
    expect(p).toEqual(aim);
    expect(steps).toBeLessThan(80);
  });
  test('already there is settled at once', () => {
    const a = { x: 0.5, y: 0.5, on: 0, rx: 0, ry: 0 };
    expect(foilTarget(a, a).settled).toBe(true);
  });
});

describe('shader source', () => {
  test('uses the three uniforms and writes premultiplied colour with a capped alpha', () => {
    for (const u of ['uniform vec2 p', 'uniform float on', 'uniform float ar', 'gl_FragColor', 'min(a,.9)']) expect(FOIL_FRAG).toContain(u);
  });
});

describe('HoloFoil markup', () => {
  test('live: children, a shader canvas, a sheen and a glare, hidden from assistive tech', () => {
    const h = renderToStaticMarkup(<HoloFoil mode="live" className="x"><b>Hi</b></HoloFoil>);
    expect(h).toContain('data-holo="live"');
    expect(h).toContain('<b>Hi</b>');
    expect(h).toContain('holo-foil-fx');
    expect(h).toContain('holo-foil-sheen');
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain('class="holo-foil x"');
  });
  test('enabled false draws nothing extra', () => {
    const h = renderToStaticMarkup(<HoloFoil enabled={false}><b>Hi</b></HoloFoil>);
    expect(h).toContain('data-holo="off"');
    expect(h).not.toContain('holo-foil-sheen');
    expect(h).not.toContain('<canvas');
  });
  test('shader off leaves the CSS foil only; still mode has no shader flag change on the element tag', () => {
    const h = renderToStaticMarkup(<HoloFoil mode="still" shader={false}>x</HoloFoil>);
    expect(h).not.toContain('<canvas');
    expect(h).toContain('holo-foil-sheen');
    expect(h).toContain('data-holo="still"');
  });
  test('as sets the element and rest props pass through', () => {
    const h = renderToStaticMarkup(<HoloFoil as="section" aria-label="Card" mode="live">x</HoloFoil>);
    expect(h.startsWith('<section')).toBe(true);
    expect(h).toContain('aria-label="Card"');
  });
  test('strength is clamped into the style variable', () => {
    expect(renderToStaticMarkup(<HoloFoil mode="live" strength={4}>x</HoloFoil>)).toContain('--hf-strength:1');
    expect(renderToStaticMarkup(<HoloFoil mode="live" strength={-1}>x</HoloFoil>)).toContain('--hf-strength:0');
  });
});
