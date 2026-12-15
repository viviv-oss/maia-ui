// maia-ui tests for Sandbox: undo grouping, A/B flipping, where a loose widget lands, and the bar's words.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const noop = () => {};

describe('History', () => {
  test('changes close together are one step; undo then redo comes back', () => {
    const h = new ui.History<number>(100, 600);
    h.record(0, 0); h.record(1, 100); h.record(2, 200); // one drag: one step back to 0
    h.record(3, 2000);
    expect(h.undo(4)).toBe(3);
    expect(h.undo(3)).toBe(0);
    expect(h.canUndo).toBe(false);
    expect(h.redo(0)).toBe(3);
    expect(h.canRedo).toBe(true);
  });
  test('a new change clears redo; the limit drops the oldest', () => {
    const h = new ui.History<number>(2, 0);
    h.record(1, 0); h.record(2, 10); h.record(3, 20);
    expect(h.undo(9)).toBe(3);
    h.record(5, 100);
    expect(h.canRedo).toBe(false);
    expect(h.undo(6)).toBe(5);
    expect(h.undo(5)).toBe(2);
    expect(h.undo(2)).toBeNull();
  });
});

describe('flipSnapshot', () => {
  test('the first flip starts B as a copy; later flips keep each side', () => {
    let s: ui.Snapshots<string> = { A: null, B: null };
    let r = ui.flipSnapshot(s, 'one', 'A', 'B');
    expect(r.show).toBe('one');
    s = r.slots;
    r = ui.flipSnapshot(s, 'two', 'B', 'A'); // B changed to two
    expect(r.show).toBe('one');
    r = ui.flipSnapshot(r.slots, 'one', 'A', 'B');
    expect(r.show).toBe('two');
  });
});

describe('placeWidget', () => {
  const size = { w: 100, h: 50 }, bounds = { w: 400, h: 300 };
  test('stays inside the window', () => {
    expect(ui.placeWidget({ x: 390, y: -40 }, size, bounds)).toEqual({ x: 292, y: 8 });
  });
  test('moves off a panel to the nearest free spot', () => {
    const panel = { x: 0, y: 200, w: 400, h: 100 };
    const at = ui.placeWidget({ x: 150, y: 220 }, size, bounds, [panel]);
    expect(at.y + size.h).toBeLessThanOrEqual(panel.y);
    expect(Math.abs(at.x - 150)).toBeLessThanOrEqual(12);
  });
  test('a full screen still gives a spot inside it', () => {
    const at = ui.placeWidget({ x: 50, y: 50 }, size, bounds, [{ x: 0, y: 0, w: 400, h: 300 }]);
    expect(at).toEqual({ x: 50, y: 50 });
  });
});

describe('Sandbox markup', () => {
  test('RemixBar names every action and greys Undo when there is none', () => {
    const out = renderToStaticMarkup(<ui.RemixBar onRemix={noop} onUndo={noop} onRedo={noop} canUndo={false} canRedo slot="A" onSlot={noop} onCopyLink={noop} onReset={noop} captions />);
    expect(out).toContain('role="toolbar"');
    for (const w of ['Remix', 'Undo', 'Redo', 'Link', 'Reset']) expect(out).toContain(w);
    expect(out).toMatch(/aria-label="Undo"[^>]*disabled|disabled[^>]*aria-label="Undo"/);
  });
  test('LockToggle says what it does', () => {
    expect(renderToStaticMarkup(<ui.LockToggle label="Zoom" locked onChange={noop} />)).toContain('aria-label="Unlock Zoom"');
    expect(renderToStaticMarkup(<ui.LockToggle label="Zoom" locked={false} onChange={noop} />)).toContain('aria-pressed="false"');
  });
  test('the grip, the widget and its home all name the control', () => {
    expect(renderToStaticMarkup(<ui.DragOutGrip label="Zoom" onOut={noop} within={() => null} />)).toContain('Put Zoom on the screen');
    const w = renderToStaticMarkup(<ui.FloatWidget label="Zoom" at={{ x: 10, y: 10 }} onMove={noop} onReturn={noop}><span>dial</span></ui.FloatWidget>);
    expect(w).toContain('aria-label="Zoom, on the screen"');
    expect(w).toContain('Put Zoom back in the panel');
    const h = renderToStaticMarkup(<ui.WidgetHome label="Zoom" onReturn={noop} />);
    expect(h).toContain('is on the screen');
    expect(h).toContain('Bring back');
  });
});
