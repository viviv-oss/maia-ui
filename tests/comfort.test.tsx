// maia-ui tests for comfort and Performance mode: resolving 'system', the <html> attributes, parsing, the store, and
// the controls' markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const sys = (o: Partial<ui.ComfortSystem> = {}): ui.ComfortSystem => ({ ...ui.noSystemPrefs, ...o });

describe('resolveComfort', () => {
  test('defaults follow the system', () => {
    const d = ui.defaultComfort();
    expect(ui.resolveComfort(d, sys())).toEqual({ reduceMotion: false, reduceTransparency: false, moreContrast: false, noFlashing: false, calm: false, quietSounds: false, performance: false, panelOpacity: 80, corners: 100 });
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
  for (const w of ['Reduce motion', 'No flashing', 'Calm visuals', 'Reduce transparency', 'Panel opacity', 'Follow system', 'Higher contrast', 'Quiet UI sounds']) expect(panel).toContain(w);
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

describe('panel opacity', () => {
  const at = (panelOpacity: ui.PanelOpacity, o: Partial<ui.ComfortPrefs> = {}, s = sys()) => ui.resolveComfort({ ...ui.defaultComfort(), ...o, panelOpacity }, s).panelOpacity;
  test('system is 80%, or solid when the OS reduces transparency', () => {
    expect(at('system')).toBe(80);
    expect(at('system', {}, sys({ reducedTransparency: true }))).toBe(100);
    // the OS asks for less transparency but Reduce transparency is turned off here: Panel opacity still follows the OS
    expect(at('system', { transparency: 'off' }, sys({ reducedTransparency: true }))).toBe(100);
  });
  test('a chosen percent is clamped and snapped, and Reduce transparency makes it solid', () => {
    expect(at(55)).toBe(55);
    expect(at(12)).toBe(40);
    expect(at(140)).toBe(100);
    expect(at(62)).toBe(60);
    expect(at(40, { transparency: 'on' })).toBe(100);
    expect(at(40, {}, sys({ reducedTransparency: true }))).toBe(100); // transparency follows the system by default
  });
  test('comfortVars: glass alpha and the strong alpha halfway to solid', () => {
    const v = (p: ui.PanelOpacity) => ui.comfortVars(ui.resolveComfort({ ...ui.defaultComfort(), panelOpacity: p }));
    expect(v('system')).toMatchObject({ '--panel-opacity': '0.8', '--panel-opacity-strong': '0.9' });
    expect(v(40)).toMatchObject({ '--panel-opacity': '0.4', '--panel-opacity-strong': '0.7' });
    expect(v(100)).toMatchObject({ '--panel-opacity': '1', '--panel-opacity-strong': '1' });
  });
  test('saved v1 state migrates: every choice kept, panel opacity follows the system', () => {
    const v1 = JSON.stringify({ v: 1, motion: 'on', transparency: 'off', contrast: 'system', flashing: 'system', calm: true, quietSounds: false, performance: true });
    const p = ui.parseComfort(v1);
    expect(p).toEqual({ ...ui.defaultComfort(), motion: 'on', transparency: 'off', calm: true, performance: true, panelOpacity: 'system' });
    expect(p.v).toBe(2);
    expect(ui.parseComfort({ panelOpacity: 73 }).panelOpacity).toBe(75);
    expect(ui.parseComfort({ panelOpacity: 'lots' }).panelOpacity).toBe('system');
    expect(ui.parseComfort({ panelOpacity: Number.NaN }).panelOpacity).toBe('system');
  });
  test('setPanelOpacity saves to the store', () => {
    ui.setPanelOpacity(47);
    expect(ui.comfort.get().panelOpacity).toBe(45);
    expect(ui.comfortState().panelOpacity).toBe(45);
    ui.setPanelOpacity('system');
    expect(ui.comfortState().panelOpacity).toBe(80);
    ui.comfort.set(ui.defaultComfort());
  });
  test('CSS: glass derives from the variables; Reduce transparency and the light tiers force them up', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = (f: string) => readFileSync(join(import.meta.dir, '..', 'src/styles', f), 'utf8');
    expect(css('tokens.css')).toContain('--glass: rgba(12, 12, 15, var(--panel-opacity, 0.8));');
    expect(css('tokens.css')).toContain('--glass-strong: rgba(9, 9, 11, var(--panel-opacity-strong, 0.9));');
    expect(css('comfort.css')).toMatch(/html\[data-transparency="reduce"\]:root \{[^}]*--panel-opacity: 1 !important;[^}]*--panel-opacity-strong: 1 !important;/);
    expect(css('capability.css')).toMatch(/--panel-opacity: 0\.94 !important;/);
  });
  test('themes draw glass at the panel opacity', () => {
    const v = ui.themeVars(ui.resolveTheme(ui.MAIA_DARK));
    expect(v['--glass']).toMatch(/^rgba\(\d+, \d+, \d+, var\(--panel-opacity, 0\.8\)\)$/);
    expect(v['--glass-strong']).toMatch(/var\(--panel-opacity-strong, 0\.9\)\)$/);
  });
  test('the control renders the value and a live preview', () => {
    const html = renderToStaticMarkup(<ui.PanelOpacityControl />);
    expect(html).toContain('Panel opacity');
    expect(html).toContain('80%');
    expect(html).toContain('comfort-opacity-preview');
  });
});

describe('corner roundness', () => {
  test('defaults to 100 %, clamps and snaps, and writes --radius-scale', () => {
    const at = (corners: number) => ui.resolveComfort({ ...ui.defaultComfort(), corners });
    expect(ui.resolveComfort(ui.defaultComfort()).corners).toBe(100);
    expect(at(-20).corners).toBe(0);
    expect(at(240).corners).toBe(150);
    expect(at(64).corners).toBe(60);
    expect(ui.comfortVars(at(60))['--radius-scale']).toBe('0.6');
    expect(ui.comfortVars(at(100))['--radius-scale']).toBe('1');
  });
  test('saved state without corners keeps 100 %; junk falls back', () => {
    expect(ui.parseComfort({ v: 2, panelOpacity: 70 }).corners).toBe(100);
    expect(ui.parseComfort({ corners: 'round' }).corners).toBe(100);
    expect(ui.parseComfort({ corners: 33 }).corners).toBe(30);
  });
  test('setCorners saves to the store', () => {
    ui.setCorners(57);
    expect(ui.comfortState().corners).toBe(60);
    ui.comfort.set(ui.defaultComfort());
  });
  test('CSS: lower radius tokens scale with --radius-scale; pills do not', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = readFileSync(join(import.meta.dir, '..', 'src/styles/tokens.css'), 'utf8');
    for (const [name, px] of [['--radius-card', 14], ['--radius-panel', 16], ['--radius-sheet', 16], ['--radius-field', 8], ['--radius-menu', 12], ['--radius-row', 6]] as const) {
      expect(css, name).toContain(`${name}: calc(${px}px * var(--radius-scale, 1));`);
    }
    expect(css).toContain('--radius-pill: 999px;');
    const lists = readFileSync(join(import.meta.dir, '..', 'src/styles/lists.css'), 'utf8');
    expect(lists).toMatch(/\.pick-item \{[^}]*border-radius: var\(--radius-row\)/);
  });
  test('the control shows only where asked', () => {
    expect(renderToStaticMarkup(<ui.ComfortPanel />)).not.toContain('Corner roundness');
    const html = renderToStaticMarkup(<ui.ComfortPanel corners />);
    expect(html).toContain('Corner roundness');
    expect(html).toContain('100%');
  });
});

test('PickList hands a right-click to onItemContextMenu', () => {
  const html = renderToStaticMarkup(<ui.PickList label="Songs" items={[{ id: 'a', label: 'A' }]} onPick={() => {}} onItemContextMenu={() => {}} />);
  expect(html).toContain('pick-item');
});

describe('captions', () => {
  test('ComfortControls captions say what each button is for, as decoration', () => {
    const html = renderToStaticMarkup(<ui.ComfortControls captions glyph={20} />);
    expect(ui.COMFORT_CAPTIONS).toEqual({ performance: 'Lighter', comfort: 'Calmer' });
    expect(html).toContain('captioned-row');
    expect(html).toContain('<small class="captioned-word" aria-hidden="true">Lighter</small>');
    expect(html).toContain('<small class="captioned-word" aria-hidden="true">Calmer</small>');
    // The buttons keep their names; the glyphs take the size asked for.
    expect(html).toContain('aria-label="Performance mode"');
    expect(html).toContain('aria-label="Comfort and motion settings"');
    expect(html.match(/width="20"/g)?.length).toBe(2);
  });
  test('without captions nothing changes', () => {
    const html = renderToStaticMarkup(<ui.ComfortControls />);
    expect(html).not.toContain('captioned');
    expect(html.match(/width="15"/g)?.length).toBe(2);
  });
  test('Captioned puts a hidden word under any button', () => {
    const html = renderToStaticMarkup(<ui.Captioned word="Lock"><ui.IconButton aria-label="Lock the look"><ui.LockIcon size={20} /></ui.IconButton></ui.Captioned>);
    expect(html.startsWith('<span class="captioned">')).toBe(true);
    expect(html).toContain('aria-label="Lock the look"');
    expect(html).toContain('<small class="captioned-word" aria-hidden="true">Lock</small>');
  });
});

describe('motion icons', () => {
  test('draws full, gentle and still as line glyphs', async () => {
    const { MotionFullIcon, MotionGentleIcon, MotionStillIcon } = await import('../src');
    const { renderToStaticMarkup } = await import('react-dom/server');
    for (const I of [MotionFullIcon, MotionGentleIcon, MotionStillIcon]) {
      const svg = renderToStaticMarkup(<I size={20} />);
      expect(svg).toContain('<svg');
      expect(svg).toContain('width="20"');
    }
  });
});

describe('music icon', () => {
  test('draws two beamed notes as a line glyph', async () => {
    const { MusicIcon } = await import('../src');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const svg = renderToStaticMarkup(<MusicIcon size={14} />);
    expect(svg).toContain('width="14"');
    expect(svg.match(/<circle/g)?.length).toBe(2);
  });
});
