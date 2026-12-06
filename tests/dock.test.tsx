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
