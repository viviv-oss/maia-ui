// TileLayout: the tree maths (read, split, close, swap, replace, move, ratio, edge, tabs) and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  addTileTab, closeTile, closeTileTab, edgeAt, focusTileTab, leafTabs, moveTile, readTiles, replaceTile, setTileRatio,
  splitTile, swapTiles, TileLayout, tileIds, type Tile,
} from '../src/components/TileLayout';

const P = (id: string, tabs?: string[]): Tile => (tabs?.length ? { kind: 'pane', id, tabs } : { kind: 'pane', id });
const base: Tile = { kind: 'split', dir: 'row', ratio: 0.4, a: P('strips'), b: { kind: 'split', dir: 'row', ratio: 0.5, a: P('eq'), b: P('fx') } };
const known = ['strips', 'eq', 'fx', 'meters', 'sound', 'roles'];

describe('tree', () => {
  test('read defensively: unknown and repeated panes dropped, a split with one side left becomes that side', () => {
    expect(readTiles(null, known, P('eq'))).toEqual(P('eq'));
    const r = readTiles({ kind: 'split', dir: 'column', ratio: 5, a: { kind: 'pane', id: 'eq' }, b: { kind: 'split', a: { kind: 'pane', id: 'eq' }, b: { kind: 'pane', id: 'nope' } } }, known, P('fx'));
    expect(r).toEqual(P('eq'));
    expect(readTiles(base, known, P('fx'))).toEqual(base);
  });
  test('read keeps pane tabs (front + siblings), drops unknown or duplicate tab ids', () => {
    const raw = { kind: 'pane', id: 'eq', tabs: ['eq', 'fx', 'nope', 'eq', 'sound'] };
    expect(readTiles(raw, known, P('strips'))).toEqual(P('eq', ['eq', 'fx', 'sound']));
    expect(leafTabs({ kind: 'pane', id: 'eq', tabs: ['fx', 'sound'] })).toEqual(['eq', 'fx', 'sound']);
  });
  test('split puts the new pane on the asked side; a pane already shown is not added twice', () => {
    const s = splitTile(base, 'eq', 'meters', 'top');
    expect(tileIds(s)).toEqual(['strips', 'meters', 'eq', 'fx']);
    expect(splitTile(base, 'eq', 'fx')).toBe(base);
  });
  test('close gives the space to the neighbour; the last pane stays', () => {
    expect(closeTile(base, 'eq')).toEqual({ kind: 'split', dir: 'row', ratio: 0.4, a: P('strips'), b: P('fx') });
    expect(closeTile(P('eq'), 'eq')).toEqual(P('eq'));
  });
  test('swap, replace (swaps when shown), move to an edge, ratio', () => {
    expect(tileIds(swapTiles(base, 'strips', 'fx'))).toEqual(['fx', 'eq', 'strips']);
    expect(tileIds(replaceTile(base, 'eq', 'meters'))).toEqual(['strips', 'meters', 'fx']);
    expect(tileIds(replaceTile(base, 'eq', 'strips'))).toEqual(['eq', 'strips', 'fx']);
    // free: never steal a shown pane (Mixer: picking Strips must not orphan EQ).
    expect(replaceTile(base, 'eq', 'strips', 'free')).toBe(base);
    expect(tileIds(replaceTile(base, 'eq', 'meters', 'free'))).toEqual(['strips', 'meters', 'fx']);
    // dismiss / close Live for Mixer room
    expect(tileIds(closeTile(base, 'eq'))).toEqual(['strips', 'fx']);
    const m = moveTile(base, 'fx', 'strips', 'bottom');
    expect(m).toEqual({ kind: 'split', dir: 'row', ratio: 0.4, a: { kind: 'split', dir: 'column', ratio: 0.5, a: P('strips'), b: P('fx') }, b: P('eq') });
    expect((setTileRatio(base, ['b'], 0.95) as { b: { ratio: number } }).b.ratio).toBe(0.9);
  });
  test('edge: the outer quarter of each side, else the middle', () => {
    const box = { left: 0, top: 0, width: 100, height: 100 };
    expect(edgeAt(5, 50, box)).toBe('left');
    expect(edgeAt(50, 95, box)).toBe('bottom');
    expect(edgeAt(50, 50, box)).toBe('center');
  });
});

describe('pane tabs', () => {
  test('addTileTab opens a free view on the same leaf without stealing; refuses if already shown', () => {
    const withTabs = addTileTab(base, 'eq', 'meters');
    expect(withTabs).toEqual({
      kind: 'split', dir: 'row', ratio: 0.4,
      a: P('strips'),
      b: { kind: 'split', dir: 'row', ratio: 0.5, a: P('meters', ['eq', 'meters']), b: P('fx') },
    });
    expect(tileIds(withTabs)).toEqual(['strips', 'eq', 'meters', 'fx']);
    expect(addTileTab(withTabs, 'eq', 'strips')).toBe(withTabs);
  });
  test('focusTileTab brings a background tab forward; closeTileTab removes one tab or the leaf', () => {
    const tabbed = addTileTab(addTileTab(P('eq'), 'eq', 'fx'), 'eq', 'sound');
    expect(tabbed).toEqual(P('sound', ['eq', 'fx', 'sound']));
    expect(focusTileTab(tabbed, 'fx')).toEqual(P('fx', ['eq', 'fx', 'sound']));
    expect(closeTileTab(tabbed, 'sound')).toEqual(P('eq', ['eq', 'fx']));
    expect(closeTileTab(P('eq', ['eq', 'fx']), 'eq')).toEqual(P('fx'));
    // last tab on a split side closes the leaf
    const side = { kind: 'split' as const, dir: 'row' as const, ratio: 0.5, a: P('strips'), b: P('eq', ['eq', 'fx']) };
    expect(closeTileTab(closeTileTab(side, 'eq'), 'fx')).toEqual(P('strips'));
  });
  test('replace on a tabbed leaf keeps sibling tabs; move lifts the whole leaf', () => {
    const tabbed: Tile = { kind: 'split', dir: 'row', ratio: 0.5, a: P('eq', ['eq', 'fx']), b: P('strips') };
    expect(replaceTile(tabbed, 'eq', 'meters', 'free')).toEqual({
      kind: 'split', dir: 'row', ratio: 0.5, a: P('meters', ['meters', 'fx']), b: P('strips'),
    });
    const moved = moveTile(tabbed, 'fx', 'strips', 'right');
    expect(tileIds(moved)).toEqual(['strips', 'eq', 'fx']);
    expect(moved).toEqual({
      kind: 'split', dir: 'row', ratio: 0.5,
      a: P('strips'),
      b: P('eq', ['eq', 'fx']),
    });
  });
});

test('markup: a header per pane with split, expand and close; tabbed leaf shows Tabs', () => {
  const html = renderToStaticMarkup(<TileLayout label="Mixer" initial={base} panes={{ strips: { title: 'Strips', render: () => <p>s</p> }, eq: { title: 'EQ', render: () => <p>e</p> }, fx: { title: 'Effects', render: () => <p>f</p> }, meters: { title: 'Meters', render: () => <p>m</p> } }} />);
  expect(html.match(/class="tile"/g)?.length).toBe(3);
  expect(html).toContain('Split EQ side by side');
  expect(html).toContain('Expand Effects');
  expect(html).toContain('Close Strips');

  const tabbed = renderToStaticMarkup(<TileLayout label="Cockpit" initial={P('eq', ['eq', 'fx'])} panes={{ eq: { title: 'EQ', render: () => <p>e</p> }, fx: { title: 'Effects', render: () => <p>f</p> } }} />);
  expect(tabbed).toContain('role="tablist"');
  expect(tabbed).toContain('EQ');
  expect(tabbed).toContain('Effects');
  expect(tabbed).toContain('data-tabs="2"');
  expect(tabbed).toContain('Close EQ tab');
});
