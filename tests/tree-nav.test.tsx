// TreeNav is new in maia-ui (15 Dec 2026). Tests: the visible rows (levels, parents, sizes and places), the keys (Up and
// Down, Home and End, Right opens then steps in, Left closes then steps out, Enter and Space pick), typeahead, and the
// markup (an ARIA tree with one Tab stop, expanded and selected states, nested groups) and its stylesheet.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { TreeNav, treeFind, treeKey, treeRows, type TreeNode } from '../src/components/TreeNav';

const css = readFileSync(`${import.meta.dir}/../src/styles/tree-nav.css`, 'utf8');
const NODES: TreeNode[] = [
  { id: 'compose', label: 'Compose' },
  { id: 'f:controls', label: 'Controls', meta: 2, children: [{ id: 'c:dial', label: 'Dial' }, { id: 'c:slider', label: 'Slider' }] },
  { id: 'f:music', label: 'Music', children: [{ id: 'c:pads', label: 'Pads' }, { id: 'c:piano', label: 'Piano roll' }] },
  { id: 'f:empty', label: 'Empty', children: [] },
];
const ids = (open: string[]) => treeRows(NODES, open).map((r) => r.node.id);

describe('treeRows', () => {
  test('closed folders hide their children', () => {
    expect(ids([])).toEqual(['compose', 'f:controls', 'f:music', 'f:empty']);
  });
  test('open folders show them, one level in, with their parent and place', () => {
    const rows = treeRows(NODES, ['f:music']);
    expect(rows.map((r) => r.node.id)).toEqual(['compose', 'f:controls', 'f:music', 'c:pads', 'c:piano', 'f:empty']);
    const pads = rows.find((r) => r.node.id === 'c:pads')!;
    expect(pads).toMatchObject({ level: 2, parent: 'f:music', folder: false, size: 2, pos: 1 });
    expect(rows.find((r) => r.node.id === 'f:music')).toMatchObject({ level: 1, folder: true, open: true, size: 4, pos: 3 });
    expect(rows.find((r) => r.node.id === 'f:empty')!.folder).toBe(true);
  });
});

describe('treeKey', () => {
  const rows = treeRows(NODES, ['f:controls']);
  test('Up and Down move a row, and stop at the ends', () => {
    expect(treeKey(rows, 'compose', 'ArrowDown')).toEqual({ focus: 'f:controls' });
    expect(treeKey(rows, 'f:controls', 'ArrowDown')).toEqual({ focus: 'c:dial' });
    expect(treeKey(rows, 'c:dial', 'ArrowUp')).toEqual({ focus: 'f:controls' });
    expect(treeKey(rows, 'compose', 'ArrowUp')).toBeNull();
    expect(treeKey(rows, 'f:empty', 'ArrowDown')).toBeNull();
  });
  test('Home and End jump', () => {
    expect(treeKey(rows, 'c:slider', 'Home')).toEqual({ focus: 'compose' });
    expect(treeKey(rows, 'compose', 'End')).toEqual({ focus: 'f:empty' });
  });
  test('Right opens a closed folder, then steps into it; nothing on an item', () => {
    expect(treeKey(rows, 'f:music', 'ArrowRight')).toEqual({ open: 'f:music' });
    expect(treeKey(rows, 'f:controls', 'ArrowRight')).toEqual({ focus: 'c:dial' });
    expect(treeKey(rows, 'c:dial', 'ArrowRight')).toBeNull();
    expect(treeKey(treeRows(NODES, ['f:empty']), 'f:empty', 'ArrowRight')).toBeNull();
  });
  test('Left closes an open folder, then steps out to its folder', () => {
    expect(treeKey(rows, 'f:controls', 'ArrowLeft')).toEqual({ close: 'f:controls' });
    expect(treeKey(rows, 'c:slider', 'ArrowLeft')).toEqual({ focus: 'f:controls' });
    expect(treeKey(rows, 'compose', 'ArrowLeft')).toBeNull();
  });
  test('Enter and Space pick; other keys do nothing; a lost focus goes to the first row', () => {
    expect(treeKey(rows, 'c:dial', 'Enter')).toEqual({ select: 'c:dial' });
    expect(treeKey(rows, 'c:dial', ' ')).toEqual({ select: 'c:dial' });
    expect(treeKey(rows, 'c:dial', 'Tab')).toBeNull();
    expect(treeKey(rows, 'gone', 'ArrowDown')).toEqual({ focus: 'compose' });
    expect(treeKey([], 'gone', 'ArrowDown')).toBeNull();
  });
});

describe('treeFind', () => {
  const rows = treeRows(NODES, ['f:music']);
  test('a letter jumps to the next row starting with it, wrapping, case-blind', () => {
    expect(treeFind(rows, 'compose', 'p')).toBe('c:pads');
    expect(treeFind(rows, 'c:pads', 'P')).toBe('c:piano');
    expect(treeFind(rows, 'c:piano', 'p')).toBe('c:pads');
    expect(treeFind(rows, 'f:empty', 'c')).toBe('compose');
  });
  test('more letters keep the current row while it still matches', () => {
    expect(treeFind(rows, 'c:pads', 'pa')).toBe('c:pads');
    expect(treeFind(rows, 'c:pads', 'pi')).toBe('c:piano');
    expect(treeFind(rows, 'c:pads', 'zz')).toBeNull();
    expect(treeFind(rows, 'c:pads', '')).toBeNull();
  });
});

describe('markup', () => {
  const out = renderToStaticMarkup(
    <TreeNav label="Components" nodes={NODES} open={['f:controls']} onOpenChange={() => {}} selected="c:slider" onSelect={() => {}} />,
  );
  test('an ARIA tree, named, with treeitems in nested groups', () => {
    expect(out).toContain('role="tree"');
    expect(out).toContain('aria-label="Components"');
    expect(out.match(/role="treeitem"/g)!.length).toBe(6);
    expect(out.match(/role="group"/g)!.length).toBe(1);
    expect(out).toContain('aria-level="2"');
  });
  test('folders say whether they are open; the picked row is selected and is the one Tab stop', () => {
    expect(out).toMatch(/data-tree-id="f:controls"[^>]*aria-expanded="true"/);
    expect(out).toMatch(/data-tree-id="f:music"[^>]*aria-expanded="false"/);
    expect(out).not.toMatch(/data-tree-id="compose"[^>]*aria-expanded/);
    expect(out).toMatch(/data-tree-id="c:slider"[^>]*aria-selected="true"[^>]*tabindex="0"/);
    expect(out.match(/tabindex="0"/g)!.length).toBe(1);
  });
  test('a count reads with its folder', () => {
    expect(out).toContain('aria-label="Controls, 2"');
    expect(out).toContain('class="tree-nav-meta"');
  });
  test('with nothing selected, the first row is the Tab stop', () => {
    const o = renderToStaticMarkup(<TreeNav label="x" nodes={NODES} open={[]} onOpenChange={() => {}} />);
    expect(o).toMatch(/data-tree-id="compose"[^>]*tabindex="0"/);
  });
  test('no nodes shows the empty note', () => {
    expect(renderToStaticMarkup(<TreeNav label="x" nodes={[]} open={[]} onOpenChange={() => {}} empty="Nothing matches" />))
      .toBe('<p class="tree-nav-empty">Nothing matches</p>');
  });
  test('the stylesheet covers selection, focus, the open chevron, reduced motion and forced colours', () => {
    for (const c of ['.tree-nav-row', '.tree-nav-chevron', '.tree-nav-label', '.tree-nav-meta', '.tree-nav-group', '.tree-nav-empty']) expect(css).toContain(c);
    expect(css).toContain('[aria-selected="true"]');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('[aria-expanded="true"]');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('forced-colors');
  });
});
