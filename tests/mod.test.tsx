// ModMeter and LfoScope (new in maia-ui): the geometry (clamped, band holds the knob, no marker when off or still), the
// words a screen reader hears, the scope path, and Reduce Motion making both still.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { LfoScope, ModMeter, modGeometry, modWords, scopePath } from '../src/components/Mod';

describe('modGeometry', () => {
  test('off: only the knob, no band or marker', () => {
    expect(modGeometry(0.4, 0.9, false, false)).toEqual({ base: 0.4, band: null, marker: null });
  });
  test('on: band from base to value, marker at the value, all clamped', () => {
    expect(modGeometry(0.5, 0.8, true, false)).toEqual({ base: 0.5, band: [0.5, 0.8], marker: 0.8 });
    expect(modGeometry(0.5, 1.7, true, false).marker).toBe(1);
    expect(modGeometry(-1, NaN, true, false)).toEqual({ base: 0, band: [0, 0], marker: 0 });
  });
  test('a span is sorted, clamped and widened to hold the knob', () => {
    expect(modGeometry(0.9, 0.3, true, false, [0.6, 0.2])).toEqual({ base: 0.9, band: [0.2, 0.9], marker: 0.3 });
    expect(modGeometry(0.5, 0.5, true, false, [-0.5, 2]).band).toEqual([0, 1]);
  });
  test('still: the band stays, the marker goes', () => {
    expect(modGeometry(0.5, 0.8, true, true, [0.3, 0.7])).toEqual({ base: 0.5, band: [0.3, 0.7], marker: null });
  });
  test('words', () => {
    expect(modWords('Drop', modGeometry(0.25, 0, false, false), false, 0)).toBe('Drop: modulation off, at 25%');
    expect(modWords('Drop', modGeometry(0.5, 0.75, true, false, [0.25, 0.75]), false, 0.75)).toBe('Drop: modulated, now 75%, between 25% to 75%');
    expect(modWords('Drop', modGeometry(0.5, 0.75, true, true, [0.25, 0.75]), true, 0.75)).toBe('Drop: modulated between 25% to 75%');
  });
});

describe('scopePath', () => {
  test('top is +1, bottom -1, clamped; empty is a flat line', () => {
    expect(scopePath([1, -1], 10, 10, 0)).toBe('M 0.00 0.00 L 10.00 10.00');
    expect(scopePath([5], 10, 10, 0)).toBe('M 0.00 0.00 L 10 0.00');
    expect(scopePath([], 10, 10)).toBe('M 0 5 L 10 5');
  });
});

describe('ModMeter and LfoScope', () => {
  test('moving: band, base and marker; a meter named for the control', () => {
    const h = renderToStaticMarkup(<ModMeter label="Washout" base={0.5} value={0.7} on still={false} span={[0.3, 0.7]} caption="1 LFO" />);
    expect(h).toContain('role="meter"');
    expect(h).toContain('aria-label="Washout modulation"');
    expect(h).toContain('data-state="moving"');
    expect(h).toContain('mod-meter-marker');
    expect(h).toContain('1 LFO');
  });
  test('still (Reduce Motion or the prop): no marker, the band stays', () => {
    const h = renderToStaticMarkup(<ModMeter label="Washout" base={0.5} value={0.7} on still span={[0.3, 0.7]} />);
    expect(h).toContain('data-state="still"');
    expect(h).toContain('mod-meter-band');
    expect(h).not.toContain('mod-meter-marker');
  });
  test('off: the knob tick only', () => {
    const h = renderToStaticMarkup(<ModMeter label="Washout" base={0.5} value={0.7} on={false} />);
    expect(h).toContain('data-state="off"');
    expect(h).not.toContain('mod-meter-band');
  });
  test('scope: a named picture, the dot only while moving', () => {
    const pts = Array.from({ length: 33 }, (_, i) => Math.sin((i / 32) * Math.PI * 2));
    expect(renderToStaticMarkup(<LfoScope label="LFO 1: sine" points={pts} phase={0.25} still={false} />)).toContain('lfo-scope-dot');
    const still = renderToStaticMarkup(<LfoScope label="LFO 1: sine" points={pts} phase={0.25} still />);
    expect(still).toContain('aria-label="LFO 1: sine"');
    expect(still).not.toContain('lfo-scope-dot');
    expect(renderToStaticMarkup(<LfoScope label="x" points={pts} phase={0.25} still={false} off />)).not.toContain('lfo-scope-dot');
  });
});
