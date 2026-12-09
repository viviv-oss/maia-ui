// DockDeck: the layout maths (per page, with a fallback), zones, tabs, the idle fade rule, the store and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as d from '../src/components/Dock';
import { DockPanel, DOCK_ACCENTS } from '../src/components/Command';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

describe('layout', () => {
  test('read defensively: junk falls back, unknown sides float, bad ids dropped', () => {
    expect(d.readDeck(null)).toEqual(d.emptyDeck());
    const r = d.readDeck({ hidden: 'yes', pages: { '/a': { items: { cap: { open: true, side: 'moon', state: 'tab', at: { x: 5, y: 'no' } }, 'bad id!': { open: true } }, zones: { right: { mode: 'tabs', front: 'cap' }, nope: {} } } } });
    expect(r.hidden).toBe(false);
    expect(r.pages['/a']!.items).toEqual({ cap: { open: true, side: 'floating', state: 'tab' } });
    expect(r.pages['/a']!.zones).toEqual({ right: { mode: 'tabs', front: 'cap' } });
  });
  test('per page, with the last layout used anywhere as the fallback', () => {
    let s = d.emptyDeck();
    expect(d.itemLayout(s, '/a', 'cap', { side: 'right' })).toEqual({ open: false, side: 'right', state: 'open' });
    s = d.setItem(s, '/a', 'cap', { open: true, side: 'left' });
    expect(d.itemLayout(s, '/a', 'cap').side).toBe('left');
    expect(d.itemLayout(s, '/b', 'cap').side).toBe('left'); // a new page starts from the latest
    s = d.setItem(s, '/b', 'cap', { side: 'bottom' });
    expect(d.itemLayout(s, '/a', 'cap').side).toBe('left'); // each page keeps its own
    expect(d.itemLayout(s, '/b', 'cap').side).toBe('bottom');
  });
  test('zones: members in mount order, the newest docked goes in front, tabs mode kept', () => {
    let s = d.emptyDeck();
    s = d.setItem(s, '/', 'a', { open: true, side: 'right' });
    s = d.setItem(s, '/', 'b', { open: true, side: 'right' });
    s = d.setItem(s, '/', 'c', { open: true, side: 'left' });
    const l = d.pageLayout(s, '/');
    expect(d.zoneMembers(l, 'right', ['c', 'b', 'a'])).toEqual(['b', 'a']);
    expect(d.zoneFront(l, 'right', ['b', 'a'])).toBe('b');
    s = d.setZone(s, '/', 'right', { mode: 'tabs', front: 'a' });
    expect(d.pageLayout(s, '/').zones.right).toEqual({ mode: 'tabs', front: 'a' });
    expect(d.zoneFront(d.pageLayout(s, '/'), 'right', ['x'])).toBe('x'); // a front that left falls back
  });
  test('opening a panel brings everything back from hidden and clean view', () => {
    const s = d.setItem({ ...d.emptyDeck(), hidden: true, clean: true }, '/', 'a', { open: true });
    expect(s.hidden || s.clean).toBe(false);
  });
  test('idle fade: only when away long enough and not engaged; near a panel counts as a move', () => {
    expect(d.isIdle(10_000, 0, 6000, false)).toBe(true);
    expect(d.isIdle(5_000, 0, 6000, false)).toBe(false);
    expect(d.isIdle(10_000, 0, 6000, true)).toBe(false);
    expect(d.isIdle(10_000, 0, 0, false)).toBe(false);
    const r = { left: 100, top: 100, right: 200, bottom: 200 };
    expect(d.nearRect(60, 150, r)).toBe(true);
    expect(d.nearRect(10, 150, r)).toBe(false);
  });
});

describe('store', () => {
  test('toggle, fold, show-all and clean view, saved per machine', () => {
    const st = mem();
    const s = d.dockDeck('t.dock.' + Math.random(), st);
    s.setPage('/x');
    s.toggle('cap');
    expect(s.item('cap').open).toBe(true);
    s.fold('cap'); expect(s.item('cap').state).toBe('tab');
    s.fold('cap'); expect(s.item('cap').state).toBe('open');
    s.toggleAll(); expect(s.get().hidden).toBe(true);
    s.toggle('cap'); expect(s.get().hidden).toBe(false); expect(s.item('cap').open).toBe(true); // toggling a hidden panel shows it
    s.toggleClean(); expect(s.get().clean).toBe(true);
    s.toggleAll(); expect(s.get()).toMatchObject({ hidden: false, clean: false });
    s.toggle('cap'); expect(s.item('cap').open).toBe(false);
    expect([...st.m.values()][0]).toContain('"/x"');
  });
  test('one store per key', () => { expect(d.dockDeck('t.same', mem())).toBe(d.dockDeck('t.same', mem())); });
});

describe('markup', () => {
  test('the deck renders its zones; a window outside a deck renders nothing', () => {
    const h = renderToStaticMarkup(<d.DockDeck page="/" storageKey={'t.m.' + Math.random()} keys={null}><p>app</p></d.DockDeck>);
    expect(h).toContain('class="dock-deck"');
    expect(h).toContain('data-side="bottom-right"');
    expect(renderToStaticMarkup(<d.DockWindow id="x" title="X">x</d.DockWindow>)).toBe('');
  });
  test('accents: colour-mapped controls set --accent-n on the panel; hidden keeps it mounted', () => {
    const h = renderToStaticMarkup(<DockPanel title="T" side="right" state="open" onSide={() => {}} onState={() => {}} accents={DOCK_ACCENTS} hidden><span data-accent="1">x</span></DockPanel>);
    expect(h).toContain('--accent-1:var(--track-7)');
    expect(h).toContain('data-accents=""');
    expect(h).toContain('hidden=""');
  });
});

describe('pops: open and dissolve', () => {
  test('timings: a quick pop, a longer dissolve', () => { expect(d.POP_MS).toBeLessThanOrEqual(200); expect(d.DISSOLVE_MS).toBe(400); });
  test('dissolve motes: spread over the panel, drift up, sweep left to right, capped', () => {
    let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const r = { left: 10, top: 20, width: 300, height: 200 };
    const m = d.dissolveMotes(r, 4, rand);
    expect(m.length).toBe(Math.round(300 * 200 / 140));
    for (const x of m) { expect(x.x).toBeGreaterThanOrEqual(10); expect(x.x).toBeLessThanOrEqual(310); expect(x.vy).toBeLessThan(0); expect(x.c).toBeLessThan(4); }
    const left = m.filter((x) => x.x < 60), right = m.filter((x) => x.x > 260);
    const avg = (a: typeof m) => a.reduce((s, x) => s + x.delay, 0) / a.length;
    expect(avg(left)).toBeLessThan(avg(right));
    expect(d.dissolveMotes({ left: 0, top: 0, width: 4000, height: 4000 }, 1, rand).length).toBe(520);
  });
  test('calm motion outside a browser', () => { expect(d.calmMotion()).toBe(true); });
  test('CSS: closing is a short fade, and Reduce Motion never pops', () => {
    const css = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/styles/dock.css'), 'utf8') as string;
    expect(css).toContain('.dock-deck .dock-panel[data-motion="closing"] { animation: dock-fade-out');
    expect(css).not.toContain('filter: blur(10px)');
    expect(css).toContain('html[data-motion="reduce"] .dock-deck .dock-panel[data-motion="opening"]');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n  \.dock-deck \.dock-panel\[data-motion="opening"\] \{ animation: dock-fade-in/);
  });
});

test('full fills the view even when an app sizes its panel (Expand used to pin a sized panel to the left edge)', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(import.meta.dir, '..', 'src/styles/command.css'), 'utf8');
  expect(css).toMatch(/\.dock-panel\[data-state="full"\] \{[^}]*inset: 8px !important;[^}]*width: auto !important;[^}]*height: auto !important;[^}]*max-width: none !important;/);
});

describe('pages keep room for the pops (7 Dec 2026)', () => {
  test('dockReserve: bottom zones reserve from their top to the bottom of the view, a right zone its width; empty zones nothing', () => {
    const z = (side: d.DockItemLayout['side'], left: number, top: number, width: number, height: number) => ({ side, rect: { left, top, width, height } });
    expect(d.dockReserve([], 1280, 800)).toEqual({ bottom: 0, right: 0 });
    expect(d.dockReserve([z('bottom-right', 900, 700, 372, 92), z('bottom-left', 0, 0, 0, 0)], 1280, 800)).toEqual({ bottom: 108, right: 0 });
    expect(d.dockReserve([z('bottom', 8, 600, 1264, 192), z('bottom-right', 900, 700, 372, 92)], 1280, 800).bottom).toBe(208);
    expect(d.dockReserve([z('right', 912, 8, 360, 784), z('top-left', 8, 8, 200, 100)], 1280, 800)).toEqual({ bottom: 0, right: 376 });
  });
  test('a faded deck lets clicks through to the page', () => {
    const css = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/styles/dock.css'), 'utf8') as string;
    expect(css).toContain('.dock-deck[data-idle] .dock-zone, .dock-deck[data-idle] .dock-float { pointer-events: none; }');
  });
  test('titleHidden: the header keeps the name for screen readers only (a tabbed zone names the panel once)', () => {
    const h = renderToStaticMarkup(<DockPanel title="yoyoy · Tape looper" titleHidden side="bottom-right" state="open" onSide={() => {}} onState={() => {}}>x</DockPanel>);
    expect(h).toContain('<span class="visually-hidden">yoyoy · Tape looper</span>');
    expect(h).toContain('data-quiet=""');
    const v = renderToStaticMarkup(<DockPanel title="yoyoy" side="bottom-right" state="open" onSide={() => {}} onState={() => {}}>x</DockPanel>);
    expect(v).not.toContain('visually-hidden');
  });
});

test('library: DockDeck takes a way to the app\'s library of panels (the zone bar\'s ☰)', async () => {
  const src = (await import('node:fs')).readFileSync((await import('node:path')).join(import.meta.dir, '../src/components/Dock.tsx'), 'utf8');
  expect(src).toContain('className="dock-btn dock-zone-mode dock-zone-library" onClick={library.onOpen}');
  const h = renderToStaticMarkup(<d.DockDeck page="/" storageKey={'t.l.' + Math.random()} keys={null} library={{ label: 'Open the pops panel', onOpen: () => {} }}><p>app</p></d.DockDeck>);
  expect(h).toContain('class="dock-deck"');
});
