// maia-ui tests for BarDraw: the markup contract (one tab stop, a named slider per bar) and the stroke maths.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('BarDraw', () => {
  test('is a named group of vertical sliders with one tab stop', () => {
    const out = html(<ui.BarDraw label="Spectrum A" values={[1, 0.5, 0.25, 0]} onChange={noop} barLabel={(i) => `Partial ${i + 1}`} />);
    expect(out).toContain('role="group"');
    expect(out).toContain('aria-label="Spectrum A"');
    expect(out.match(/role="slider"/g)?.length).toBe(4);
    expect(out.match(/tabindex="0"/g)?.length).toBe(1);
    expect(out).toContain('aria-label="Partial 2"');
    expect(out).toContain('aria-valuetext="50%"');
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('--bars:4');
    expect(out).not.toContain('aria-readonly');
  });

  test('draws a ghost set, dims bars past dimFrom, and is read-only without onChange', () => {
    const out = html(<ui.BarDraw label="View" values={[0.2, 0.4, 0.6]} ghost={[1, 1, 1]} dimFrom={2} color="#8fb3ff" />);
    expect(out.match(/class="bar-draw-ghost"/g)?.length).toBe(3);
    expect(out.match(/data-dim="true"/g)?.length).toBe(1);
    expect(out).toContain('aria-readonly="true"');
    expect(out).toContain('--bar-on:#8fb3ff');
  });

  test('a stroke fills every bar between its ends along a line, clamped to 0..1', () => {
    expect(ui.strokeBars([0, 0, 0, 0, 0], 0, 0, 4, 1)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(ui.strokeBars([0, 0, 0, 0, 0], 3, 1, 1, 0)).toEqual([0, 0, 0.5, 1, 0]);
    expect(ui.strokeBars([0.3, 0.3], 1, 0.9, 1, 2)).toEqual([0.3, 1]);
    expect(ui.strokeBars([], 0, 0, 3, 1)).toEqual([]);
  });
});
