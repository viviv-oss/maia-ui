// maia-ui tests for comfort and Performance mode: resolving 'system', the <html> attributes, parsing, the store, and
// the controls' markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const sys = (o: Partial<ui.ComfortSystem> = {}): ui.ComfortSystem => ({ ...ui.noSystemPrefs, ...o });

describe('resolveComfort', () => {
  test('defaults follow the system', () => {
    const d = ui.defaultComfort();
    expect(ui.resolveComfort(d, sys())).toEqual({ reduceMotion: false, reduceTransparency: false, moreContrast: false, noFlashing: false, calm: false, quietSounds: false, performance: false });
    const s = ui.resolveComfort(d, sys({ reducedMotion: true, reducedTransparency: true, moreContrast: true }));
    expect(s.reduceMotion && s.reduceTransparency && s.moreContrast).toBe(true);
    expect(s.noFlashing).toBe(true); // follows motion when left on system
  });
  test('on and off override the system', () => {
    const p = { ...ui.defaultComfort(), motion: 'off' as const, flashing: 'on' as const };
    const s = ui.resolveComfort(p, sys({ reducedMotion: true }));
    expect(s.reduceMotion).toBe(false);
    expect(s.noFlashing).toBe(true);
    expect(ui.resolveComfort({ ...ui.defaultComfort(), motion: 'on' }, sys()).reduceMotion).toBe(true);
  });
  test('performance is its own switch and is not counted as a comfort setting', () => {
    const s = ui.resolveComfort({ ...ui.defaultComfort(), performance: true }, sys());
    expect(s.performance).toBe(true);
    expect(s.reduceMotion || s.moreContrast).toBe(false);
    expect(ui.comfortActive(s)).toBe(false);
  });
});

test('attributes', () => {
  const a = ui.comfortAttributes(ui.resolveComfort({ ...ui.defaultComfort(), motion: 'on', calm: true, performance: true }, sys()));
  expect(a).toEqual({
    'data-motion': 'reduce', 'data-transparency': 'full', 'data-contrast': 'normal', 'data-flashing': 'off',
    'data-calm': 'on', 'data-ui-sounds': 'on', 'data-performance': 'on',
  });
  expect(Object.keys(a)).toEqual([...ui.COMFORT_ATTRIBUTES]);
});

test('parse never throws and falls back field by field', () => {
  expect(ui.parseComfort('nope')).toEqual(ui.defaultComfort());
  expect(ui.parseComfort({ motion: 'sideways', calm: true, performance: 'yes' })).toEqual({ ...ui.defaultComfort(), calm: true });
});

test('store persists and notifies', () => {
  const mem = new Map<string, string>();
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  const s = ui.createComfortStore(storage);
  let seen = 0;
  s.subscribe(() => seen++);
  s.set({ motion: 'on', performance: true });
  expect(seen).toBe(1);
  expect(ui.createComfortStore(storage).get()).toMatchObject({ motion: 'on', performance: true });
});

test('page helpers work without a DOM', () => {
  expect(typeof ui.comfortMotionReduced()).toBe('boolean');
  expect(ui.comfortFrameInterval()).toBe(0);
  ui.comfort.set({ performance: true });
  expect(ui.comfortPerformance()).toBe(true);
  expect(ui.comfortFrameInterval()).toBe(1000 / ui.PERFORMANCE_FPS);
  expect(ui.comfortDecor()).toBe(false);
  expect(ui.togglePerformanceMode()).toBe(false);
  expect(ui.toggleReduceMotion()).toBe(true);
  expect(ui.comfortMotionReduced()).toBe(true);
  ui.comfort.set(ui.defaultComfort());
});

test('controls render', () => {
  const menu = renderToStaticMarkup(<ui.ComfortMenu />);
  expect(menu).toContain('aria-label="Comfort and motion settings"');
  expect(menu).toContain('aria-expanded="false"');
  const panel = renderToStaticMarkup(<ui.ComfortPanel sounds />);
  for (const w of ['Reduce motion', 'No flashing', 'Calm visuals', 'Reduce transparency', 'Higher contrast', 'Quiet UI sounds']) expect(panel).toContain(w);
  expect(renderToStaticMarkup(<ui.ComfortPanel />)).not.toContain('Quiet UI sounds');
  expect(renderToStaticMarkup(<ui.PerformanceToggle />)).toContain('aria-label="Performance mode"');
  expect(renderToStaticMarkup(<ui.ComfortControls />)).toContain('comfort-controls');
});

test('comfortMotionQuery follows the setting and fires change', () => {
  const q = ui.comfortMotionQuery();
  let n = 0;
  const f = () => n++;
  q.addEventListener('change', f);
  ui.comfort.set({ motion: 'on' });
  expect(q.matches).toBe(true);
  ui.comfort.set({ calm: true }); // not a motion change
  ui.comfort.set({ motion: 'off' });
  expect(q.matches).toBe(false);
  expect(n).toBe(2);
  q.removeEventListener('change', f);
  ui.comfort.set({ motion: 'on' });
  expect(n).toBe(2);
  ui.comfort.set(ui.defaultComfort());
});

describe('hydration', () => {
  test('server markup is always the defaults, whatever is saved or set on this machine (no #418 on hydration)', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const m = await import('../src/index');
    const before = m.comfort.get();
    m.comfort.set({ motion: 'on', calm: true });
    try {
      const out = renderToStaticMarkup(<m.ComfortMenu />);
      expect(out).not.toContain('comfort-dot');
      expect(out).not.toContain('aria-pressed="true"');
    } finally { m.comfort.set(before); }
  });
});
