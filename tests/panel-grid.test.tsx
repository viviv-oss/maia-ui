// PanelGrid: the layout maths (read, order, move, nudge, resize, rows) and the markup in and out of Arrange mode.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { emptyPanelLayout, fullPanelLayout, heightFor, movePanel, readPanelPresets, nudgePanel, PanelGrid, PanelGridItem, panelOrder, readPanelLayout, resizePanel, rowsFor } from '../src/components/PanelGrid';

const ids = ['stream', 'jam', 'mixer', 'eq'];

describe('layout', () => {
  test('read defensively: junk dropped, sizes clamped, rows null kept', () => {
    expect(readPanelLayout(null, 12)).toEqual(emptyPanelLayout());
    expect(readPanelLayout('x', 12)).toEqual(emptyPanelLayout());
    const r = readPanelLayout({ order: ['jam', 'jam', 'bad id!', 3, 'stream'], sizes: { jam: { cols: 40, rows: 0 }, mixer: { cols: 'wide' }, eq: { cols: 4, rows: null }, 'no way': { cols: 2 } } }, 12);
    expect(r.order).toEqual(['jam', 'stream']);
    expect(r.sizes).toEqual({ jam: { cols: 12, rows: 1, col: null }, eq: { cols: 4, rows: null, col: null } });
  });
  test('order: the saved order first (existing ids only), then the rest in default order', () => {
    expect(panelOrder({ order: ['eq', 'gone', 'jam'], sizes: {} }, ids)).toEqual(['eq', 'jam', 'stream', 'mixer']);
    expect(panelOrder(emptyPanelLayout(), ids)).toEqual(ids);
  });
  test('move before or after a target; onto itself or an unknown target changes nothing', () => {
    const l = emptyPanelLayout();
    expect(movePanel(l, ids, 'eq', 'jam').order).toEqual(['stream', 'eq', 'jam', 'mixer']);
    expect(movePanel(l, ids, 'stream', 'mixer', true).order).toEqual(['jam', 'mixer', 'stream', 'eq']);
    expect(movePanel(l, ids, 'jam', 'jam')).toBe(l);
    expect(movePanel(l, ids, 'jam', 'nope')).toBe(l);
  });
  test('nudge one place, clamped at the ends', () => {
    const l = emptyPanelLayout();
    expect(nudgePanel(l, ids, 'jam', 1).order).toEqual(['stream', 'mixer', 'jam', 'eq']);
    expect(nudgePanel(l, ids, 'stream', -1)).toBe(l);
    expect(nudgePanel(l, ids, 'eq', 1)).toBe(l);
  });
  test('resize clamps to the grid; rows null fits the content again', () => {
    const fb = { cols: 6, rows: null };
    let l = resizePanel(emptyPanelLayout(), 'jam', { cols: 0 }, fb, 12);
    expect(l.sizes.jam).toEqual({ cols: 1, rows: null, col: null });
    l = resizePanel(l, 'jam', { cols: 99, rows: 50 }, fb, 12);
    expect(l.sizes.jam).toEqual({ cols: 12, rows: 50, col: null });
    l = resizePanel(l, 'jam', { rows: null }, fb, 12);
    expect(l.sizes.jam).toEqual({ cols: 12, rows: null, col: null });
  });
  test('a start column keeps the panel inside the grid; dropping on a panel joins its column', () => {
    expect(readPanelLayout({ sizes: { jam: { cols: 8, col: 9 } } }, 12).sizes.jam).toEqual({ cols: 4, rows: null, col: 9 });
    let l = resizePanel(emptyPanelLayout(), 'mixer', { col: 5, cols: 12 }, { cols: 8, rows: null }, 12);
    expect(l.sizes.mixer).toEqual({ cols: 8, rows: null, col: 5 });
    l = movePanel(l, ids, 'jam', 'mixer', false, { target: l.sizes.mixer!, mover: { cols: 12, rows: null }, columns: 12 });
    expect(l.sizes.jam).toEqual({ cols: 8, rows: null, col: 5 });
    expect(panelOrder(l, ids).indexOf('jam')).toBe(panelOrder(l, ids).indexOf('mixer') - 1);
  });
  test('presets read defensively; a full layout writes out every panel', () => {
    expect(readPanelPresets({ ' Jam night ': { order: ['jam'] }, '': {}, x: 'junk' }, 12)).toEqual({ 'Jam night': { order: ['jam'], sizes: {} }, x: emptyPanelLayout() });
    const full = fullPanelLayout({ order: ['eq'], sizes: { eq: { cols: 6, rows: null } } }, ids, (id) => (id === 'eq' ? { cols: 6, rows: null } : { cols: 12, rows: null }));
    expect(full.order).toEqual(['eq', 'stream', 'jam', 'mixer']);
    expect(full.sizes.jam).toEqual({ cols: 12, rows: null, col: null });
  });
  test('rows hold the content and the gap; the height given back fits inside', () => {
    expect(rowsFor(100, 4, 12)).toBe(28);
    expect(rowsFor(0, 4, 12)).toBe(3);
    expect(heightFor(28, 4, 12)).toBe(100);
    expect(heightFor(1, 4, 12)).toBe(0);
  });
});

describe('markup', () => {
  test('outside a grid an item is just its children', () => {
    expect(renderToStaticMarkup(<PanelGridItem id="jam" label="Jam"><p>hi</p></PanelGridItem>)).toBe('<p>hi</p>');
  });
  test('arrange mode shows a labelled handle and the grips; normal mode none', () => {
    const on = renderToStaticMarkup(<PanelGrid label="Cockpit" arrange><PanelGridItem id="jam" label="Jam"><p>hi</p></PanelGridItem></PanelGrid>);
    expect(on).toContain('role="region"');
    expect(on).toContain('aria-label="Cockpit"');
    expect(on).toContain('data-arrange="true"');
    expect(on).toContain('Move Jam.');
    expect(on.match(/panel-grid-grip/g)?.length).toBe(3);
    const off = renderToStaticMarkup(<PanelGrid label="Cockpit" arrange={false}><PanelGridItem id="jam" label="Jam"><p>hi</p></PanelGridItem></PanelGrid>);
    expect(off).not.toContain('panel-grid-handle');
    expect(off).toContain('data-panel-id="jam"');
  });
  test('arrange mode shows the layout bar with the built-in layouts; a start column places the panel', () => {
    const html = renderToStaticMarkup(<PanelGrid label="C" arrange storageKey="k" builtins={{ Default: emptyPanelLayout() }} defaults={{ jam: { cols: 8, col: 5 } }}><PanelGridItem id="jam" label="Jam"><p>hi</p></PanelGridItem></PanelGrid>);
    expect(html).toContain('panel-grid-bar');
    expect(html).toContain('Load a layout'); // the built-in layouts are in its list, drawn when it opens
    expect(html).toContain('grid-column:5 / span 8');
  });
  test('a default size sets the column span', () => {
    const html = renderToStaticMarkup(<PanelGrid label="C" arrange={false} defaults={{ jam: { cols: 4 } }}><PanelGridItem id="jam" label="Jam"><p>hi</p></PanelGridItem></PanelGrid>);
    expect(html).toContain('grid-column:span 4');
  });
});
