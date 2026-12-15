import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('Island', () => {
  test('Tab wraps inside the open island, both ways', () => {
    expect(ui.islandTab(-1, 3, false)).toBe(0);
    expect(ui.islandTab(-1, 3, true)).toBe(2);
    expect(ui.islandTab(2, 3, false)).toBe(0);
    expect(ui.islandTab(0, 3, true)).toBe(2);
    expect(ui.islandTab(0, 0, false)).toBe(-1);
  });
  test('resting: a named pill, collapsed, with the live line and no panel', () => {
    const h = renderToStaticMarkup(<ui.Island glyph="S" label="Menu: links and view" status="Systems" dot="#b7a2ff"><a href="#x">Email</a></ui.Island>);
    expect(h).toContain('aria-label="Menu: links and view"');
    expect(h).toContain('aria-expanded="false"');
    expect(h).toContain('role="status"');
    expect(h).toContain('Systems');
    expect(h).not.toContain('island-panel');
  });
  test('open: the panel is in the page and tied to the pill; still turns the motion off', () => {
    const h = renderToStaticMarkup(<ui.Island glyph="S" label="Menu" open still><a href="#x">Email</a></ui.Island>);
    expect(h).toContain('aria-expanded="true"');
    expect(h).toContain('class="island-panel"');
    expect(h).toContain('data-still="true"');
    const ctl = /aria-controls="([^"]+)"/.exec(h)![1];
    expect(h).toContain(`id="${ctl}"`);
  });
  test('an aside sits beside the resting pill, and the shimmer is skipped when still', () => {
    const h = renderToStaticMarkup(<ui.Island glyph="S" label="Menu" aside={<button type="button">view</button>} shimmer><p>x</p></ui.Island>);
    expect(h).toContain('class="island-aside"'); expect(h).toContain('data-shimmer="true"');
    expect(renderToStaticMarkup(<ui.Island glyph="S" label="Menu" shimmer still><p>x</p></ui.Island>)).not.toContain('data-shimmer');
  });
});
