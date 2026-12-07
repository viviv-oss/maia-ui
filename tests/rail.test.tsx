// Rail controls (new in maia-ui): the width maths and keys, the reorder maths and keys, and the names a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FoldGroup, PinButton, ReorderList, ResizeHandle, moveItem, reorderKey, resizeKey, resizeWidth, type WidthBounds } from '../src/components/Rail';

const B: WidthBounds = { min: 180, max: 360, collapsed: 60 };

describe('ResizeHandle', () => {
  test('widths stay in bounds and snap to icons under the line', () => {
    expect(resizeWidth(500, B)).toBe(360);
    expect(resizeWidth(150, B)).toBe(180); // above the snap line (120): held at min
    expect(resizeWidth(119, B)).toBe(60);
    expect(resizeWidth(100, { ...B, snap: 90 })).toBe(180);
    expect(resizeWidth(100, { min: 180, max: 360 })).toBe(180); // no collapse
    expect(resizeWidth(Number.NaN, B)).toBe(180);
  });
  test('keys step, collapse at the bottom, and come back to min', () => {
    expect(resizeKey('ArrowRight', 200, B, 216)).toBe(208);
    expect(resizeKey('ArrowRight', 200, B, 216, true)).toBe(232);
    expect(resizeKey('ArrowLeft', 184, B, 216)).toBe(60);
    expect(resizeKey('ArrowRight', 60, B, 216)).toBe(180);
    expect(resizeKey('ArrowLeft', 60, B, 216)).toBe(60);
    expect(resizeKey('Home', 250, B, 216)).toBe(60);
    expect(resizeKey('End', 250, B, 216)).toBe(360);
    expect(resizeKey('Enter', 300, B, 216)).toBe(216);
    expect(resizeKey('ArrowUp', 300, B, 216)).toBeNull();
    expect(resizeKey('ArrowLeft', 200, B, 216, false, 'left')).toBe(208); // a right-hand panel grows to the left
  });
  test('a named, focusable separator with its value', () => {
    const h = renderToStaticMarkup(<ResizeHandle label="Sidebar" width={60} onWidth={() => {}} bounds={B} defaultWidth={216} />);
    expect(h).toContain('role="separator"');
    expect(h).toContain('tabindex="0"');
    expect(h).toContain('aria-label="Resize Sidebar"');
    expect(h).toContain('aria-valuemin="60"');
    expect(h).toContain('aria-valuetext="Sidebar collapsed to icons"');
    expect(h).toContain('data-collapsed="true"');
  });
});

describe('FoldGroup', () => {
  test('the heading says whether it is open and which body it controls', () => {
    const h = renderToStaticMarkup(<FoldGroup title="Find" open={false} onOpen={() => {}}><a href="#x">x</a></FoldGroup>);
    expect(h).toContain('aria-expanded="false"');
    expect(h).toMatch(/aria-controls="([^"]+)"[\s\S]*id="\1"/);
    expect(h).toContain('hidden=""');
  });
  test('bare drops the heading and always shows the body', () => {
    const h = renderToStaticMarkup(<FoldGroup title="Find" open={false} onOpen={() => {}} bare><a href="#x">x</a></FoldGroup>);
    expect(h).not.toContain('<button');
    expect(h).not.toContain('hidden=""');
  });
});

describe('PinButton', () => {
  test('a toggle named for what it does', () => {
    expect(renderToStaticMarkup(<PinButton label="Library" pinned={false} onPin={() => {}} />)).toContain('aria-label="Pin Library"');
    const on = renderToStaticMarkup(<PinButton label="Library" pinned onPin={() => {}} tabIndex={-1} />);
    expect(on).toContain('aria-label="Unpin Library"');
    expect(on).toContain('aria-pressed="true"');
    expect(on).toContain('tabindex="-1"');
  });
});

describe('ReorderList', () => {
  test('moving items', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 1, 9)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a'], 3, 0)).toEqual(['a']);
  });
  test('Alt+arrows move, plain arrows do not', () => {
    expect(reorderKey('ArrowUp', true, 1, 3)).toBe(0);
    expect(reorderKey('ArrowUp', true, 0, 3)).toBeNull();
    expect(reorderKey('ArrowDown', true, 1, 3)).toBe(2);
    expect(reorderKey('End', true, 0, 3)).toBe(2);
    expect(reorderKey('ArrowDown', false, 1, 3)).toBeNull();
  });
  test('draggable rows in a named list with a hint', () => {
    const h = renderToStaticMarkup(<ReorderList label="Pinned" ids={['a', 'b']} onReorder={() => {}} nameOf={(id) => id} render={(id) => <a href={`#${id}`}>{id}</a>} />);
    expect(h).toContain('aria-label="Pinned"');
    expect(h).toContain('draggable="true"');
    expect(h).toContain('data-reorder-id="b"');
    expect(h).toContain('Alt with the up and down arrows');
    expect(h).toContain('aria-live="polite"');
  });
});
