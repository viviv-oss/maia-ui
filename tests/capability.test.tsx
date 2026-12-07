// maia-ui tests for capability tiers: the pure pick (old phones, old browsers, low memory, Data Saver, overrides), the
// link override, the <html> attributes and classes, the boot script agreeing with the module, the boot script's own
// detection in a faked old Safari, and its watchdog (a prerendered page keeps its words; an empty one gets a dark page).
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const F = (o: Partial<ui.CapabilityFeatures> = {}): ui.CapabilityFeatures => ({ ...ui.FULL_FEATURES, cores: 8, memory: 8, ...o });

// Rough profiles of the devices friends have.
const DEVICES: Record<string, ui.CapabilityFeatures> = {
  desktop: F(),
  'iPhone, Safari 15.0': F({ cssHas: false, cssColorMix: false, cssContainer: false, cssDvh: false, scrollTimeline: false, offscreenCanvas: false, cores: 6, memory: null }),
  'iPhone, Safari 16.4': F({ cssHas: true, cssColorMix: true, scrollTimeline: false, offscreenCanvas: true, cores: 6, memory: null }),
  'old Android, Chrome 90': F({ cssHas: false, cssColorMix: false, cssContainer: false, cssDvh: false, scrollTimeline: false, cores: 8, memory: 2 }),
  'Android Go, 1 GB': F({ cores: 4, memory: 1 }),
  'no WebGL': F({ webgl: false, webgl2: false }),
  'no IntersectionObserver': F({ intersectionObserver: false }),
  'Data Saver': F({ saveData: true }),
  'dual core': F({ cores: 2 }),
  'reduced motion': F({ reducedMotion: true }),
};

describe('pickCapability', () => {
  test('a modern desktop is full and moving', () => {
    const p = ui.pickCapability(DEVICES.desktop);
    expect(p).toMatchObject({ tier: 'full', auto: 'full', source: 'auto', why: [], still: false });
  });
  test('a 3 to 4 year old iPhone (Safari 15) and an old Android Chrome get lite, with the reason', () => {
    const s = ui.pickCapability(DEVICES['iPhone, Safari 15.0']);
    expect(s.tier).toBe('lite');
    expect(s.why).toContain('an older browser engine');
    expect(s.still).toBe(true);
    const a = ui.pickCapability(DEVICES['old Android, Chrome 90']);
    expect(a.tier).toBe('lite');
    expect(a.why).toEqual(['an older browser engine', '2 GB memory']);
  });
  test('Safari 16.4 is full', () => expect(ui.pickCapability(DEVICES['iPhone, Safari 16.4']).tier).toBe('full'));
  test('little memory or a missing platform is basic', () => {
    expect(ui.pickCapability(DEVICES['Android Go, 1 GB'])).toMatchObject({ tier: 'basic', why: ['1 GB memory'] });
    expect(ui.pickCapability(DEVICES['no IntersectionObserver']).tier).toBe('basic');
  });
  test('no WebGL, Data Saver and two cores are lite', () => {
    expect(ui.pickCapability(DEVICES['no WebGL']).why).toEqual(['no WebGL']);
    expect(ui.pickCapability(F({ webgl2: false })).why).toEqual(['WebGL 1 only']);
    expect(ui.pickCapability(DEVICES['Data Saver']).tier).toBe('lite');
    expect(ui.pickCapability(DEVICES['dual core']).why).toEqual(['2 cores']);
  });
  test('reduced motion stills visuals but keeps the tier', () => {
    expect(ui.pickCapability(DEVICES['reduced motion'])).toMatchObject({ tier: 'full', still: true });
  });
  test('a chosen tier wins and remembers what auto would pick', () => {
    expect(ui.pickCapability(DEVICES.desktop, 'lite')).toMatchObject({ tier: 'lite', auto: 'full', source: 'chosen', still: true });
    expect(ui.pickCapability(DEVICES['Android Go, 1 GB'], 'full')).toMatchObject({ tier: 'full', auto: 'basic', source: 'chosen' });
  });
});

describe('overrides', () => {
  test('links', () => {
    expect(ui.overrideFromSearch('?lite=1')).toBe('lite');
    expect(ui.overrideFromSearch('?a=b&lite')).toBe('lite');
    expect(ui.overrideFromSearch('?lite=0')).toBe('auto');
    expect(ui.overrideFromSearch('?tier=basic')).toBe('basic');
    expect(ui.overrideFromSearch('?tier=nonsense')).toBe(null);
    expect(ui.overrideFromSearch('?direction=B')).toBe(null);
  });
  test('saved values parse, anything else is auto', () => {
    expect(ui.parseOverride('lite')).toBe('lite');
    expect(ui.parseOverride('huge')).toBe('auto');
    expect(ui.parseOverride(null)).toBe('auto');
  });
});

describe('html attributes and classes', () => {
  test('lite on old Safari', () => {
    const p = ui.pickCapability(DEVICES['iPhone, Safari 15.0']);
    expect(ui.capabilityAttributes(p)).toEqual({ 'data-tier': 'lite', 'data-tier-source': 'auto', 'data-still': 'on' });
    const c = ui.capabilityClasses(p);
    expect(c[0]).toBe('tier-lite');
    expect(c).toContain('no-css-has');
    expect(c).toContain('no-color-mix');
    expect(c).not.toContain('no-webgl2');
  });
  test('outside a browser: full, nothing missing', () => {
    expect(ui.detectCapabilities()).toEqual(ui.FULL_FEATURES);
    expect(ui.capabilityClasses(ui.pickCapability(ui.FULL_FEATURES))).toEqual(['tier-full']);
  });
});

/* The boot script, run in a small fake browser -------------------------------------------------------------------- */

const BOOT = readFileSync(resolve(import.meta.dir, '../src/capability-boot.js'), 'utf8');

interface FakeEl { id?: string; tag: string; attrs: Record<string, string>; style: Record<string, string> & { cssText?: string }; children: FakeEl[]; textContent: string; hidden?: boolean; firstChild: FakeEl | null; className: string;
  setAttribute(k: string, v: string): void; getAttribute(k: string): string | null; removeAttribute(k: string): void; appendChild(c: FakeEl): FakeEl; insertBefore(c: FakeEl, r: FakeEl | null): FakeEl;
  getContext?: (k: string) => object | null; classList: { add(c: string): void; remove(c: string): void; contains(c: string): boolean } }

function el(tag: string, text = ''): FakeEl {
  const e: FakeEl = {
    tag, attrs: {}, style: {}, children: [], textContent: text, className: '',
    get firstChild() { return e.children[0] ?? null; },
    setAttribute(k, v) { e.attrs[k] = v; }, getAttribute(k) { return k in e.attrs ? e.attrs[k] : null; }, removeAttribute(k) { delete e.attrs[k]; },
    appendChild(c) { e.children.push(c); e.textContent += c.textContent; return c; },
    insertBefore(c) { e.children.unshift(c); return c; },
    classList: {
      add(c) { if (!e.classList.contains(c)) e.className = (e.className + ' ' + c).trim(); },
      remove(c) { e.className = e.className.split(' ').filter((x) => x && x !== c).join(' '); },
      contains(c) { return e.className.split(' ').includes(c); },
    },
  };
  return e;
}

interface Env { css?: (q: string) => boolean; gl?: { webgl: boolean; webgl2: boolean }; nav?: Record<string, unknown>; extra?: Record<string, unknown>; search?: string; saved?: string | null; rootText?: string; script?: Record<string, string> }

function boot(env: Env = {}) {
  const store = new Map<string, string>(env.saved ? [['maia:capability', env.saved]] : []);
  const html = el('html');
  const body = el('body');
  const root = el('div', env.rootText ?? '');
  if (env.rootText) root.children.push(el('main', env.rootText));
  const script = el('script');
  for (const [k, v] of Object.entries(env.script ?? {})) script.setAttribute(`data-${k}`, v);
  const timers: (() => void)[] = [];
  const listeners: Record<string, ((e: unknown) => void)[]> = {};
  const document = {
    documentElement: html, body, readyState: 'complete', currentScript: script,
    createElement: (tag: string) => { const e = el(tag); if (tag === 'canvas') e.getContext = (k) => ((env.gl ?? { webgl: true, webgl2: true })[k as 'webgl'] ? {} : null); return e; },
    createTextNode: (t: string) => el('#text', t),
    getElementById: (id: string) => (id === 'root' ? root : null),
    addEventListener() {},
  };
  function Fn() {}
  const AC = function () {} as unknown as { prototype: object };
  AC.prototype = { audioWorklet: {} };
  const window: Record<string, unknown> = {
    document, navigator: { hardwareConcurrency: 8, deviceMemory: 8, ...(env.nav ?? {}) },
    location: { search: env.search ?? '' },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } },
    CSS: { supports: env.css ?? (() => true) },
    matchMedia: () => ({ matches: false }),
    IntersectionObserver: Fn, ResizeObserver: Fn, AudioContext: AC, AudioWorkletNode: Fn, OffscreenCanvas: Fn, MediaSource: Fn,
    WebAssembly: { validate: () => true },
    CanvasRenderingContext2D: function () {},
    addEventListener: (t: string, f: (e: unknown) => void) => { (listeners[t] ??= []).push(f); },
    ...(env.extra ?? {}),
  };
  const setTimeout = (f: () => void) => { timers.push(f); return timers.length; };
  new Function('window', 'document', 'setTimeout', BOOT)(window, document, setTimeout);
  return { window, html, body, root, store, timers, listeners };
}

describe('capability boot script', () => {
  test('is plain ES5: no let, const, arrows, template strings or optional chaining', () => {
    const code = BOOT.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'(?:[^'\\]|\\.)*'/g, "''");
    expect(code).not.toMatch(/\b(let|const|class)\s/);
    expect(code).not.toMatch(/=>|`|\?\.|\?\?/);
  });
  test('agrees with pickCapability on every device and every choice', () => {
    const { window } = boot();
    const pick = window.__maiaPick as (f: ui.CapabilityFeatures, o: ui.CapabilityOverride) => ui.CapabilityPick;
    for (const f of Object.values(DEVICES)) for (const o of ['auto', 'full', 'lite', 'basic'] as const) {
      expect(pick(f, o)).toEqual(ui.pickCapability(f, o));
    }
  });
  test('a modern browser: full on <html> before the first paint', () => {
    const { window, html } = boot();
    expect((window.__maiaCaps as ui.CapabilityPick).tier).toBe('full');
    expect(html.attrs['data-tier']).toBe('full');
    expect(html.className).toBe('tier-full');
  });
  test('old Safari (no :has, no color-mix): lite, with the missing classes', () => {
    const { html, window } = boot({ css: (q) => !/:has|color-mix|container|dvh|animation-timeline/.test(q) });
    expect(html.attrs['data-tier']).toBe('lite');
    expect(html.attrs['data-still']).toBe('on');
    expect(html.classList.contains('no-css-has')).toBe(true);
    expect(html.classList.contains('no-color-mix')).toBe(true);
    expect((window.__maiaCaps as ui.CapabilityPick).features).toMatchObject({ cssHas: false, webgl2: true, audioWorklet: true });
  });
  test('no WebGL2 and no AudioWorklet are detected', () => {
    const { window } = boot({ gl: { webgl: true, webgl2: false }, extra: { AudioWorkletNode: undefined } });
    const c = window.__maiaCaps as ui.CapabilityPick;
    expect(c.features.webgl2).toBe(false);
    expect(c.features.audioWorklet).toBe(false);
    expect(c.tier).toBe('lite');
  });
  test('low memory and Data Saver from the navigator', () => {
    expect(boot({ nav: { deviceMemory: 1 } }).html.attrs['data-tier']).toBe('basic');
    expect(boot({ nav: { connection: { saveData: true } } }).html.attrs['data-tier']).toBe('lite');
  });
  test('?lite=1 forces lite and is saved; ?lite=0 goes back to auto; a saved choice is read', () => {
    const a = boot({ search: '?lite=1' });
    expect(a.html.attrs['data-tier']).toBe('lite');
    expect(a.html.attrs['data-tier-source']).toBe('chosen');
    expect(a.store.get('maia:capability')).toBe('lite');
    expect(boot({ search: '?lite=0', saved: 'lite' }).html.attrs['data-tier']).toBe('full');
    expect(boot({ saved: 'basic' }).html.attrs['data-tier']).toBe('basic');
  });
  test('watchdog on a prerendered page: keeps the words, adds a dark note, drops to basic', () => {
    const words = 'An ecosystem of fun. viviv makes ozo and small open building blocks for music and visuals.';
    const { timers, html, body, root, window } = boot({ rootText: words, script: { title: 'viviv' } });
    expect(timers.length).toBe(2);
    timers[0]!(); // the start timeout: the module never booted
    expect(html.attrs['data-tier']).toBe('basic');
    expect((window.__maiaCaps as { failed: boolean }).failed).toBe(true);
    expect(root.style.display).toBeUndefined();
    expect(body.children[0]!.textContent).toContain('viviv is showing its simple version');
    expect(body.style.background).toBe('#05050a');
  });
  test('watchdog on an empty page: hides the root and shows a dark "needs a newer browser" page', () => {
    const { listeners, root, body } = boot({ script: { title: 'ozo studio' } });
    listeners.error![0]!({ message: "SyntaxError: Unexpected token '.'" });
    expect(root.style.display).toBe('none');
    expect(body.children[0]!.textContent).toContain('ozo studio needs a newer browser');
    expect(body.children[0]!.style.cssText).toContain('background:#05050a');
  });
  test('a booted page stands the watchdog down', () => {
    const { window, timers, html } = boot({ rootText: 'x'.repeat(60) });
    window.__maiaBooted = true;
    for (const t of timers) t();
    expect(html.attrs['data-tier']).toBe('full');
  });
});

describe('CapabilityControl', () => {
  test('renders the four choices and the reason (server: full)', () => {
    const html = renderToStaticMarkup(<ui.CapabilityControl />);
    for (const w of ['Auto', 'Full', 'Lite', 'Basic', 'Page weight', 'Auto picked full']) expect(html).toContain(w);
    expect(html).toContain('role="radiogroup"');
  });
  test('words for a chosen tier', () => {
    expect(ui.capabilityWords(ui.pickCapability(DEVICES['dual core'], 'basic'))).toBe('Basic is chosen here. Auto would pick lite (2 cores).');
  });
});

describe('ComfortPanel weight row', () => {
  test('off by default, on with weight', () => {
    expect(renderToStaticMarkup(<ui.ComfortPanel />)).not.toContain('Page weight');
    expect(renderToStaticMarkup(<ui.ComfortPanel weight />)).toContain('Page weight');
  });
});
