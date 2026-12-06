// maia-ui tests for SpectrumBars and bandLevels.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('bandLevels', () => {
  test('splits bins into the asked number of 0..1 bands', () => {
    const bins = new Uint8Array(1024).fill(255);
    const out = ui.bandLevels(bins, 8);
    expect(out).toHaveLength(8);
    for (const v of out) expect(v).toBeCloseTo(1, 5);
  });
  test('silence is zero, and empty input gives no bands', () => {
    expect(ui.bandLevels(new Uint8Array(512), 6).every((v) => v === 0)).toBe(true);
    expect(ui.bandLevels([], 6)).toEqual([]);
  });
  test('low bands follow low bins', () => {
    const bins = new Uint8Array(1024);
    for (let i = 0; i < 20; i++) bins[i] = 200;
    const out = ui.bandLevels(bins, 8);
    expect(out[0]).toBeGreaterThan(0.5);
    expect(out[7]).toBe(0);
  });
});

describe('SpectrumBars', () => {
  test('draws one bar per level, scaled, decorative by default', () => {
    const html = renderToStaticMarkup(<ui.SpectrumBars levels={[0.5, 1, 0]} />);
    expect(html.match(/<i /g)).toHaveLength(3);
    expect(html).toContain('scaleY(0.500)');
    expect(html).toContain('scaleY(0.080)');
    expect(html).toContain('aria-hidden="true"');
  });
  test('idle rests at an even height; a label makes it an image', () => {
    const html = renderToStaticMarkup(<ui.SpectrumBars levels={[]} count={4} active={false} label="Level" />);
    expect(html.match(/scaleY\(0\.120\)/g)).toHaveLength(4);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Level"');
  });
});
