// TileGrid (new in maia-ui): the grid key map, and the names and states a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { TileGrid, tileKey } from '../src/components/TileGrid';

const items = ['ziriz', 'tabat', 'wawaw', 'humuh', 'gonog'];
const grid = (value: string | null, extra = {}) => renderToStaticMarkup(
  <TileGrid label="Plugins" items={items} itemKey={(x) => x} itemLabel={(x) => `${x}, a synth`} render={(x, s) => <b>{s ? `[${x}]` : x}</b>} value={value} onPick={() => {}} {...extra} />);

describe('TileGrid', () => {
  test('arrows move across and down a wrapped grid, and stop at the edges', () => {
    expect(tileKey('ArrowRight', 0, 5, 2)).toBe(1);
    expect(tileKey('ArrowLeft', 0, 5, 2)).toBe(0);
    expect(tileKey('ArrowDown', 1, 5, 2)).toBe(3);
    expect(tileKey('ArrowDown', 3, 5, 2)).toBe(3);
    expect(tileKey('ArrowUp', 3, 5, 2)).toBe(1);
    expect(tileKey('ArrowUp', 1, 5, 2)).toBe(1);
    expect(tileKey('End', 0, 5, 2)).toBe(4);
    expect(tileKey('Home', 4, 5, 2)).toBe(0);
    expect(tileKey('a', 0, 5, 2)).toBeNull();
    expect(tileKey('ArrowRight', 0, 0, 2)).toBeNull();
  });
  test('one listbox with an option per tile, the picked one selected and the only tab stop', () => {
    const h = grid('wawaw');
    expect(h).toContain('role="listbox"');
    expect(h).toContain('aria-label="Plugins"');
    expect(h.match(/role="option"/g)?.length).toBe(5);
    expect(h).toContain('aria-label="wawaw, a synth"');
    expect(h).toContain('[wawaw]');
    expect(h.match(/aria-selected="true"/g)?.length).toBe(1);
    expect(h.match(/tabindex="0"/g)?.length).toBe(1);
    expect(h).toContain('--tile-min:220px');
  });
  test('no pick: the first tile takes the tab stop; no items: the empty text', () => {
    expect(grid(null)).toMatch(/aria-label="ziriz, a synth" tabindex="0"/);
    expect(renderToStaticMarkup(<TileGrid label="P" items={[]} itemKey={(x: string) => x} itemLabel={(x) => x} render={(x) => x} value={null} onPick={() => {}} empty="No plugins match." />)).toContain('No plugins match.');
  });
  test('row: one row of same-width tiles, and the arrows move along it', () => {
    expect(grid('tabat', { row: true, minWidth: 120 })).toContain('class="tile-grid tile-grid-row"');
    expect(grid('tabat')).not.toContain('tile-grid-row');
    expect(tileKey('ArrowRight', 1, 5, 5)).toBe(2);
    const css = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/styles/tile-grid.css'), 'utf8') as string;
    expect(css).toContain('.tile-grid-row { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: var(--tile-min, 220px); }');
  });
});
