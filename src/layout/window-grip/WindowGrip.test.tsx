// WindowGrip: its pure maths (drag and keys inside min and max) and its markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

describe('size', () => {
  test('a drag adds to the starting size, in whole pixels', () => {
    expect(ui.windowGripSize({ width: 800, height: 500 }, 40.4, -20.6)).toEqual({ width: 840, height: 479 });
  });
  test('it stays inside min and max', () => {
    expect(ui.windowGripSize({ width: 800, height: 500 }, -900, -900, { width: 600, height: 400 })).toEqual({ width: 600, height: 400 });
    expect(ui.windowGripSize({ width: 800, height: 500 }, 900, 900, undefined, { width: 1200, height: 900 })).toEqual({ width: 1200, height: 900 });
  });
  test('arrows step, Shift steps five times as far, other keys do nothing', () => {
    expect(ui.windowGripKey('ArrowRight', false)).toEqual({ dx: 20, dy: 0 });
    expect(ui.windowGripKey('ArrowUp', true, 10)).toEqual({ dx: 0, dy: -50 });
    expect(ui.windowGripKey('a', false)).toBeNull();
  });
});

describe('markup', () => {
  test('a named button that says its size', () => {
    const html = renderToStaticMarkup(<ui.WindowGrip width={880} height={500} onResize={() => {}} />);
    expect(html).toContain('aria-label="Resize window"');
    expect(html).toContain('880 by 500');
    expect(html).toContain('class="window-grip"');
  });
});
