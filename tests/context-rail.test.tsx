// ContextRail (new in maia-ui): the arrow, digit and fold maths, and what a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ContextRail, railDigit, railFolded, railKey, type ContextRailItem } from '../src/components/ContextRail';

const ITEMS: ContextRailItem[] = [
  { id: 'a', label: 'Live' }, { id: 'b', label: 'Jobs', disabled: true }, { id: 'c', label: 'Local Models' }, { id: 'd', label: 'Hand-offs', disabled: true },
];

describe('railKey', () => {
  test('arrows skip disabled items and never wrap', () => {
    expect(railKey('ArrowRight', ITEMS, 0)).toBe(2);
    expect(railKey('ArrowRight', ITEMS, 2)).toBeNull();
    expect(railKey('ArrowLeft', ITEMS, 2)).toBe(0);
    expect(railKey('ArrowLeft', ITEMS, 0)).toBeNull();
  });
  test('Home and End land on the first and last item that is on', () => {
    expect(railKey('Home', ITEMS, 2)).toBe(0);
    expect(railKey('End', ITEMS, 0)).toBe(2);
    expect(railKey('x', ITEMS, 0)).toBeNull();
  });
});

describe('railDigit', () => {
  test('1 to 9 pick the item in that place, unless it is off', () => {
    expect(railDigit('1', ITEMS)?.id).toBe('a');
    expect(railDigit('3', ITEMS)?.id).toBe('c');
    expect(railDigit('2', ITEMS)).toBeNull();
    expect(railDigit('9', ITEMS)).toBeNull();
    expect(railDigit('0', ITEMS)).toBeNull();
    expect(railDigit('a', ITEMS)).toBeNull();
  });
});

describe('railFolded', () => {
  test('only the last two rows stay open', () => {
    expect([0, 1].map((i) => railFolded(2, i))).toEqual([false, false]);
    expect([0, 1, 2].map((i) => railFolded(3, i))).toEqual([true, false, false]);
    expect([0, 1, 2, 3].map((i) => railFolded(4, i))).toEqual([true, true, false, false]);
    expect(railFolded(3, 0, 3)).toBe(false);
  });
});

describe('ContextRail', () => {
  const html = renderToStaticMarkup(<ContextRail label="Places and views" onSelect={() => {}} levels={[
    { label: 'Places', activeId: 'x', items: [{ id: 'x', label: 'Sites', href: '#/s', badge: 2 }, { id: 'y', label: 'Streams', href: '#/t' }] },
    { label: 'Sites', activeId: 'q', items: [{ id: 'p', label: 'Deploys', href: '#/p' }, { id: 'q', label: 'Gate', disabled: true, hint: 'Coming' }] },
    { label: 'Deploys', items: [{ id: 'r', label: 'History' }] },
  ]} />);
  test('a named nav with a named list per level', () => {
    expect(html).toContain('aria-label="Places and views"');
    expect(html).toContain('aria-label="Places"');
    expect(html).toContain('aria-label="Sites"');
  });
  test('the path item is current, with one tab stop per row', () => {
    expect(html).toContain('aria-current="page"');
    expect((html.match(/tabindex="0"/g) ?? []).length).toBe(3);
  });
  test('a disabled tab says so and is not a link; a count is named', () => {
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('href="#/q"');
    expect(html).toContain('aria-label="2 waiting"');
  });
  test('the first row folds when three rows are open', () => {
    expect(html).toContain('data-rail-level="0" data-folded=""');
    expect(html).not.toContain('data-rail-level="1" data-folded=""');
  });
});
