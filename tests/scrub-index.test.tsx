import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const items = [{ id: 'a', mark: 'a1f0', label: 'Intro' }, { id: 'b', mark: '4a9d', label: 'Systems' }, { id: 'c', mark: '9b12', label: 'Contact' }];

describe('ScrubIndex', () => {
  test('a point along the rail picks an item, clamped to the ends', () => {
    expect(ui.scrubPick(0, 90, 3)).toBe(0);
    expect(ui.scrubPick(45, 90, 3)).toBe(1);
    expect(ui.scrubPick(89, 90, 3)).toBe(2);
    expect(ui.scrubPick(-20, 90, 3)).toBe(0);
    expect(ui.scrubPick(400, 90, 3)).toBe(2);
    expect(ui.scrubPick(10, 0, 3)).toBe(0);
  });
  test('arrows, Home and End move; other keys do nothing', () => {
    expect(ui.scrubKey(0, 'ArrowDown', 3)).toBe(1);
    expect(ui.scrubKey(2, 'ArrowDown', 3)).toBe(2);
    expect(ui.scrubKey(1, 'ArrowUp', 3)).toBe(0);
    expect(ui.scrubKey(1, 'Home', 3)).toBe(0);
    expect(ui.scrubKey(0, 'End', 3)).toBe(2);
    expect(ui.scrubKey(0, 'a', 3)).toBeNull();
  });
  test('one tab stop, each mark named by its full label, the current one selected', () => {
    const h = renderToStaticMarkup(<ui.ScrubIndex items={items} current="b" onJump={() => {}} />);
    expect(h).toContain('aria-label="Jump to a section"');
    expect((h.match(/tabindex="0"/g) ?? []).length).toBe(1);
    expect(h).toContain('role="option" aria-selected="true" aria-label="Systems"');
    expect(h).toContain('aria-hidden="true">4a9d</span>');
  });
});
