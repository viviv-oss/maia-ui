// SpectrumBars: bar count, the floor and ceiling, the idle state, the height token and the class list; bandLevels edges.
// (The first cases of both are in tests/spectrum.test.tsx.)
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const bars = (out: string) => [...out.matchAll(/scaleY\(([\d.]+)\)/g)].map((m) => Number(m[1]));

describe('SpectrumBars', () => {
  test('levels are held between 0.08 and 1', () => {
    expect(bars(html(<ui.SpectrumBars levels={[-1, 0.3, 4]} />))).toEqual([0.08, 0.3, 1]);
  });

  test('count wins over the levels: missing ones show the floor, extra ones are dropped', () => {
    expect(bars(html(<ui.SpectrumBars levels={[0.5]} count={3} />))).toEqual([0.5, 0.08, 0.08]);
    expect(bars(html(<ui.SpectrumBars levels={[0.5, 0.6, 0.7]} count={2} />))).toEqual([0.5, 0.6]);
  });

  test('no levels and no count: eight bars', () => {
    expect(bars(html(<ui.SpectrumBars levels={[]} />))).toHaveLength(8);
  });

  test('active marks the row; idle does not and rests every bar at 0.12', () => {
    const live = html(<ui.SpectrumBars levels={[0.9]} className="mine" />);
    expect(live).toContain('class="spectrum-bars is-active mine"');
    const idle = html(<ui.SpectrumBars levels={[0.9, 0.2]} active={false} />);
    expect(idle).toContain('class="spectrum-bars"');
    expect(bars(idle)).toEqual([0.12, 0.12]);
  });

  test('height sets --sb-h (18 px by default)', () => {
    expect(html(<ui.SpectrumBars levels={[0.5]} />)).toContain('--sb-h:18px');
    expect(html(<ui.SpectrumBars levels={[0.5]} height={30} />)).toContain('--sb-h:30px');
  });

  test('without a label it has no role or name', () => {
    const out = html(<ui.SpectrumBars levels={[0.5]} />);
    expect(out).not.toContain('role=');
    expect(out).not.toContain('aria-label');
  });
});

describe('bandLevels', () => {
  test('no bands asked for gives none', () => {
    expect(ui.bandLevels(new Uint8Array(256).fill(128), 0)).toEqual([]);
  });

  test('every band stays within 0..1 and high bins reach the top band', () => {
    const bins = new Uint8Array(1024);
    for (let i = 400; i < 600; i++) bins[i] = 255;
    const out = ui.bandLevels(bins, 8);
    for (const v of out) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(out[0]).toBe(0);
    expect(out[7]).toBeGreaterThan(0.5);
  });
});
