// SampleWave: the column maths, where the marks sit (reversed too) and the markup it renders.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { SampleWave, waveColumns, waveMarks } from './SampleWave';

describe('wave columns', () => {
  test('each column holds its lowest and highest sample, never above zero low or below zero high', () => {
    const { lo, hi } = waveColumns([0.5, -0.25, 0.1, 0.2, -0.8, 0.9, 0.3, 0.4], 4);
    expect([...lo]).toEqual([-0.25, 0, -0.800000011920929, 0]);
    expect([...hi]).toEqual([0.5, 0.20000000298023224, 0.8999999761581421, 0.4000000059604645]);
  });
  test('more columns than samples leaves the rest silent', () => {
    const { lo, hi } = waveColumns([1], 3);
    expect([...hi]).toEqual([1, 0, 0]);
    expect([...lo]).toEqual([0, 0, 0]);
  });
});

describe('wave marks', () => {
  test('the region in either order, and the loop lines only when the loop is on', () => {
    expect(waveMarks({ start: 0.8, end: 0.2 })).toEqual({ region: [0.2, 0.8], lines: [] });
    expect(waveMarks({ loop: true, loopStart: 0.25, loopEnd: 0.75 }).lines).toEqual([{ at: 0.25, dashed: false }, { at: 0.75, dashed: false }]);
  });
  test('slices take the place of the loop marks, dashed', () => {
    expect(waveMarks({ loop: true, slices: [0.5] }).lines).toEqual([{ at: 0.5, dashed: true }]);
  });
  test('reversed, everything mirrors', () => {
    const m = waveMarks({ start: 0.1, end: 0.4, loop: true, loopStart: 0.2, loopEnd: 0.3, reverse: true });
    expect(m.region[0]).toBeCloseTo(0.6);
    expect(m.region[1]).toBeCloseTo(0.9);
    expect(m.lines[0]!.at).toBeCloseTo(0.8);
  });
});

describe('SampleWave markup', () => {
  test('a named image around a ScopeFrame, 120 px by default, with the label in the corner', () => {
    const html = renderToStaticMarkup(<SampleWave label="Kick · root C2 · 0.40 s" channels={[new Float32Array(8)]} />);
    expect(html).toContain('class="sample-wave"');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Kick · root C2 · 0.40 s"');
    expect(html).toContain('height:120px');
    expect(html).toContain('<span class="scope-label">Kick · root C2 · 0.40 s</span>');
  });
  test('its colours are its own tokens on the theme', () => {
    const css = readFileSync(join(import.meta.dir, 'sample-wave.css'), 'utf8');
    expect(css).toContain('--sw-wave: var(--ink)');
    expect(css).toContain('--sw-mark: var(--accent)');
  });
});
