// PanelLayer: the placement maths (safe region, clamp, snap, free spot, fold before overlap, docking), the saved layout
// (read defensively, tabs join and detach), and the markup outside a browser.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import {
  FOLDED_H, FloatPanel, PanelLayer, arrange, clampRect, closePanel, detachTab, dockRect, emptyPanelPage, floatRegion, freeSpot,
  guessEdge, joinTabs, keyNudge, keyboardInset, layoutPage, openGroups, openPanel, overlaps, panelDockAt, panelStore, readPanels,
  regionInsets, safeRegion, snapRect, stackInto,
} from '../src/components/PanelLayer';

const view = { x: 0, y: 0, w: 390, h: 844 };
const none = { top: 0, right: 0, bottom: 0, left: 0 };

describe('safe region', () => {
  test('the notch and home indicator insets, then a margin', () => {
    expect(safeRegion(view, { top: 47, right: 0, bottom: 34, left: 0 })).toEqual({ x: 8, y: 55, w: 374, h: 747 });
  });
  test('a top band and a bottom bar are off limits; a hidden guard is ignored', () => {
    const r = safeRegion(view, none, [
      { rect: { x: 0, y: 0, w: 390, h: 120 }, edge: 'top' },
      { rect: { x: 0, y: 700, w: 390, h: 144 }, edge: 'bottom' },
      { rect: { x: 0, y: 0, w: 0, h: 0 }, edge: 'left' },
    ]);
    expect(r).toEqual({ x: 8, y: 128, w: 374, h: 564 });
  });
  test('the visual viewport shrinks for the keyboard; the inset is measured from it', () => {
    expect(keyboardInset(844, { height: 508, offsetTop: 0 })).toBe(336);
    expect(keyboardInset(844, null)).toBe(0);
    expect(safeRegion({ x: 0, y: 0, w: 390, h: 508 }, none).h).toBe(492);
  });
  test('a guard\'s edge, when none is given, is the side its centre is nearest', () => {
    expect(guessEdge({ x: 0, y: 0, w: 390, h: 80 }, 390, 844)).toBe('top');
    expect(guessEdge({ x: 0, y: 780, w: 390, h: 64 }, 390, 844)).toBe('bottom');
    expect(guessEdge({ x: 0, y: 100, w: 60, h: 600 }, 1440, 900)).toBe('left');
  });
  test('as CSS insets', () => {
    expect(regionInsets({ x: 8, y: 128, w: 374, h: 564 }, 390, 844)).toEqual({ top: 128, left: 8, right: 8, bottom: 152 });
  });
});

describe('placing', () => {
  const region = { x: 8, y: 8, w: 1000, h: 700 };
  test('clamp moves a panel back on screen and shrinks it to fit (a desktop layout on a phone)', () => {
    expect(clampRect({ x: 1200, y: 40, w: 480, h: 300 }, { x: 8, y: 60, w: 374, h: 700 })).toEqual({ x: 8, y: 60, w: 374, h: 300 });
    expect(clampRect({ x: -50, y: -50, w: 100, h: 20 }, region, { w: 160, h: 44 })).toEqual({ x: 8, y: 8, w: 160, h: 44 });
  });
  test('snap: to the region\'s edge, flush beside a neighbour with the gap, and only within reach', () => {
    expect(snapRect({ x: 15, y: 300, w: 200, h: 100 }, region, []).x).toBe(8);
    const n = { x: 300, y: 300, w: 200, h: 100 };
    expect(snapRect({ x: 515, y: 310, w: 200, h: 100 }, region, [n]).x).toBe(508);
    expect(snapRect({ x: 540, y: 310, w: 200, h: 100 }, region, [n]).x).toBe(540);
    // a neighbour far away on y does not pull on x
    expect(snapRect({ x: 515, y: 600, w: 200, h: 80 }, region, [n]).x).toBe(515);
  });
  test('overlap counts the gap; touching at the gap is fine', () => {
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 18, y: 0, w: 10, h: 10 }, 8)).toBe(false);
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 17, y: 0, w: 10, h: 10 }, 8)).toBe(true);
  });
  test('a free spot: the wanted one when free, else the nearest free one, else none', () => {
    const taken = [{ x: 8, y: 8, w: 300, h: 200 }];
    expect(freeSpot({ x: 400, y: 8, w: 200, h: 100 }, region, taken)).toEqual({ x: 400, y: 8, w: 200, h: 100 });
    const moved = freeSpot({ x: 20, y: 20, w: 200, h: 100 }, region, taken)!;
    expect(overlaps(moved, taken[0]!, 8)).toBe(false);
    expect(freeSpot({ x: 0, y: 0, w: 2000, h: 100 }, region, [])).toBeNull();
  });
  test('arrange: the newest gives way, folds before it overlaps, and only then is crowded', () => {
    const small = { x: 0, y: 0, w: 300, h: 220 };
    const out = arrange([{ id: 'a', rect: { x: 0, y: 0, w: 300, h: 200 } }, { id: 'b', rect: { x: 0, y: 0, w: 300, h: 200 } }], small);
    expect(out[0]).toEqual({ id: 'a', rect: { x: 0, y: 0, w: 300, h: 200 }, folded: false, crowded: false });
    expect(out[1]!.folded).toBe(true); // no room for b at full size: it shows folded... or crowded when even that won't fit
    const roomy = arrange([{ id: 'a', rect: { x: 8, y: 8, w: 300, h: 200 } }, { id: 'b', rect: { x: 8, y: 8, w: 300, h: 200 } }], region);
    expect(roomy.every((o) => !o.folded)).toBe(true);
    expect(overlaps(roomy[0]!.rect, roomy[1]!.rect, 8)).toBe(false);
    const tight = arrange([{ id: 'a', rect: { x: 0, y: 0, w: 300, h: 300 } }, { id: 'b', rect: { x: 0, y: 0, w: 300, h: 300 } }], { x: 0, y: 0, w: 300, h: 300 });
    expect(tight[1]).toMatchObject({ folded: true, crowded: true });
    // a crowded panel steps aside and takes no room, so a later one can still use the space it would have had
    const three = arrange([{ id: 'a', rect: { x: 0, y: 0, w: 300, h: 300 } }, { id: 'b', rect: { x: 0, y: 0, w: 300, h: 300 } }, { id: 'c', rect: { x: 0, y: 0, w: 300, h: 300 } }], { x: 0, y: 0, w: 300, h: 300 });
    expect(three.map((o) => o.crowded)).toEqual([false, true, true]);
    // a compact panel folds to its slim header, so it fits where a full header would not
    const slim = arrange([{ id: 'a', rect: { x: 0, y: 0, w: 300, h: 260 } }, { id: 'b', rect: { x: 0, y: 0, w: 300, h: 90 }, foldH: 28 }], { x: 0, y: 0, w: 300, h: 300 });
    expect(slim[1]).toMatchObject({ folded: true, crowded: false });
    expect(FOLDED_H).toBe(44);
  });
});

describe('docking', () => {
  const region = { x: 8, y: 100, w: 1000, h: 600 };
  test('the pointer near the left, right or bottom edge docks; corners and the top float', () => {
    const all = ['float', 'left', 'right', 'bottom'] as const;
    expect(panelDockAt(20, 400, region, all)).toBe('left');
    expect(panelDockAt(1000, 400, region, all)).toBe('right');
    expect(panelDockAt(500, 690, region, all)).toBe('bottom');
    expect(panelDockAt(20, 690, region, all)).toBe('float');
    expect(panelDockAt(500, 110, region, all)).toBe('float');
    expect(panelDockAt(20, 400, region, ['float', 'bottom'])).toBe('float');
  });
  test('a strip runs the length of its edge; floats keep to what is left', () => {
    expect(dockRect('left', 320, region)).toEqual({ x: 8, y: 100, w: 320, h: 600 });
    expect(dockRect('bottom', 200, region)).toEqual({ x: 8, y: 500, w: 1000, h: 200 });
    const left = dockRect('left', 320, region), bot = dockRect('bottom', 200, region);
    expect(floatRegion(region, [{ dock: 'left', rect: left }, { dock: 'bottom', rect: bot }])).toEqual({ x: 336, y: 100, w: 672, h: 392 });
  });
});

describe('the saved layout', () => {
  test('read defensively', () => {
    const s = readPanels({ pages: { '/a': { items: { ok: { open: true, dock: 'left', rect: { x: 1, y: 2, w: 3, h: 4 }, size: 300 }, 'bad id!': { open: true }, nan: { open: true, rect: { x: NaN } } }, order: ['ok', 5], sheet: 'nope' } } });
    expect(s.pages['/a']!.items.ok).toEqual({ open: true, dock: 'left', rect: { x: 1, y: 2, w: 3, h: 4 }, size: 300 });
    expect(s.pages['/a']!.items['bad id!']).toBeUndefined();
    expect(s.pages['/a']!.items.nan).toEqual({ open: true, dock: 'float' });
    expect(s.pages['/a']!.order).toEqual(['ok']);
    expect(s.pages['/a']!.sheet).toBe('half');
    expect(readPanels('junk')).toEqual({ pages: {} });
  });
  test('open brings a panel to the front; groups come oldest first', () => {
    let p = openPanel(openPanel(emptyPanelPage(), 'a'), 'b');
    expect(openGroups(p, ['a', 'b']).map((g) => g.group)).toEqual(['a', 'b']);
    p = openPanel(p, 'a');
    expect(openGroups(p, ['a', 'b']).map((g) => g.group)).toEqual(['b', 'a']);
    expect(openGroups(closePanel(p, 'a'), ['a', 'b']).map((g) => g.group)).toEqual(['b']);
  });
  test('tabs: join takes the target\'s frame; detach floats it and hands the frame on', () => {
    let p = openPanel(openPanel(emptyPanelPage(), 'a'), 'b');
    p = { ...p, items: { ...p.items, a: { ...p.items.a!, rect: { x: 10, y: 10, w: 300, h: 200 } } } };
    p = joinTabs(p, 'b', 'a');
    const gs = openGroups(p, ['a', 'b']);
    expect(gs).toEqual([{ group: 'a', members: ['a', 'b'], front: 'b' }]);
    expect(p.items.b!.rect).toEqual({ x: 10, y: 10, w: 300, h: 200 });
    // take a out (the frame's key): b keeps the frame under its own name
    const q = detachTab(p, 'a', { x: 400, y: 10, w: 300, h: 200 });
    expect(openGroups(q, ['a', 'b']).map((g) => [g.group, g.members])).toEqual([['b', ['b']], ['a', ['a']]]);
  });
  test('layoutPage: one strip per edge, floats never overlap', () => {
    let p = emptyPanelPage();
    for (const id of ['a', 'b', 'c']) p = openPanel(p, id);
    p = { ...p, items: { ...p.items, a: { ...p.items.a!, dock: 'right' } } };
    const region = { x: 8, y: 8, w: 1200, h: 800 };
    const defs = { b: { rect: { x: 20, y: 20, w: 300, h: 200 } }, c: { rect: { x: 20, y: 20, w: 300, h: 200 } } };
    const out = layoutPage(p, ['a', 'b', 'c'], region, defs);
    expect(out.a!.dock).toBe('right');
    expect(overlaps(out.b!.rect, out.c!.rect, 8)).toBe(false);
    expect(overlaps(out.a!.rect, out.c!.rect, 0)).toBe(false);
  });
  test('the store keeps one layout per page and saves it', () => {
    const mem = new Map<string, string>();
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const s = panelStore('test.panels', st);
    s.update('/x', (p) => openPanel(p, 'mixer'));
    expect(s.page('/x').items.mixer!.open).toBe(true);
    expect(s.page('/y').items.mixer).toBeUndefined();
    expect(JSON.parse(mem.get('test.panels')!).pages['/x'].items.mixer.open).toBe(true);
  });
});

describe('keys and markup', () => {
  test('arrows move, Alt+arrows resize, Shift takes bigger steps', () => {
    const r = { x: 100, y: 100, w: 300, h: 200 };
    expect(keyNudge(r, 'ArrowRight', false, false)).toEqual({ ...r, x: 116 });
    expect(keyNudge(r, 'ArrowDown', true, true)).toEqual({ ...r, h: 264 });
    expect(keyNudge(r, 'Enter', false, false)).toBeNull();
  });
  test('the layer renders its children on the server; panels wait for the browser', () => {
    const html = renderToStaticMarkup(<PanelLayer page="/t"><main>page</main><FloatPanel id="m" title="Mixer" defaultOpen>body</FloatPanel></PanelLayer>);
    expect(html).toContain('<main>page</main>');
    expect(html).toContain('panel-layer-probe');
  });
  test('a FloatPanel outside a layer says so', () => {
    expect(() => renderToStaticMarkup(<FloatPanel id="m" title="Mixer">x</FloatPanel>)).toThrow(/PanelLayer/);
  });
});

describe('fit, one surface, drags that always end', () => {
  const css = (f: string) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
  const src = readFileSync(new URL('../src/components/PanelLayer.tsx', import.meta.url), 'utf8');
  test('a new stack fits again: joining clears sized on every member', () => {
    let p = emptyPanelPage();
    p = { ...p, items: { a: { open: true, dock: 'float', sized: true, rect: { x: 0, y: 0, w: 200, h: 300 } }, b: { open: true, dock: 'float', rect: { x: 300, y: 0, w: 200, h: 100 } } } };
    const j = joinTabs(p, 'b', 'a');
    expect(Object.values(j.items).some((it) => it.sized)).toBe(false);
  });
  test('sized survives a reload, and only as true', () => {
    const s = readPanels({ pages: { x: { items: { a: { open: true, dock: 'float', sized: true }, b: { open: true, dock: 'float', sized: 'yes' } } } } });
    expect(s.pages.x!.items.a!.sized).toBe(true);
    expect(s.pages.x!.items.b!.sized).toBeUndefined();
  });
  test('every floating panel draws the one panel surface, which comfort and the lite tiers can make solid', () => {
    expect(css('panel-layer.css')).toContain('background: var(--panel-surface); -webkit-backdrop-filter: var(--panel-surface-blur)');
    for (const t of ['--panel-surface:', '--panel-surface-blur:', '--panel-surface-border:', '--panel-surface-shadow:', '--panel-surface-radius:']) expect(css('tokens.css')).toContain(t);
    expect(css('comfort.css')).toContain('--panel-surface-blur: none !important');
    expect(css('capability.css')).toContain('--panel-surface-blur: none !important');
  });
  test('a drag ends however the release comes: captured resize, no button held, lost capture, window blur, a quick flick', () => {
    expect(src).toContain("if (kind === 'size') { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); }");
    expect(src).toContain("(e.buttons & 1) === 0) { end(e); return; }");
    expect(src.match(/onLostPointerCapture=\{lost\}/g)?.length).toBe(2);
    expect(src).toContain("window.addEventListener('blur', blur)");
    expect(src).toContain('const l = liveNow.current;');
  });
});

describe('stack tabs', () => {
  const css = readFileSync(new URL('../src/styles/panel-layer.css', import.meta.url), 'utf8');
  const float = (extra: Record<string, unknown> = {}) => ({ open: true, dock: 'float' as const, rect: { x: 0, y: 0, w: 200, h: 120 }, ...extra });
  test('the + stacks another panel (or a whole stack) into this one, the picked one in front', () => {
    let p = emptyPanelPage();
    p = { ...p, items: { a: float(), b: float({ group: 'c' }), c: float() } };
    const n = stackInto(p, 'b', 'a');
    expect(n.items.b!.group).toBe('a'); expect(n.items.c!.group).toBe('a');
    expect(n.front.a).toBe('b');
    expect(openGroups(n, ['a', 'b', 'c']).length).toBe(1);
    expect(stackInto(n, 'c', 'a')).toBe(n); // already together
  });
  test('a lone panel shows no tabs; the front tab is marked by the accent line, never a solid pill', () => {
    const out = renderToStaticMarkup(<PanelLayer page="t" storageKey="t-tabs" label="Panels"><FloatPanel id="solo" title="Solo" defaultOpen>x</FloatPanel></PanelLayer>);
    expect(out).not.toContain('role="tablist"');
    expect(css).toMatch(/\.panel-tab\[aria-selected="true"\] \{ background: rgba\(255, 255, 255, 0\.08\)/);
    expect(css).toContain('.panel-tab[aria-selected="true"]::after');
    expect(css).not.toContain('rgba(246, 246, 243, 0.94); color: var(--ink-on-solid); cursor: grab');
  });
});
