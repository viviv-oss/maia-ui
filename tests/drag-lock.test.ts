// The shared drag lock (src/lib/dragLock.ts, 16 Dec 2026, the owner: "while I'm moving the dial, I shouldn't be able to
// select text and a label"). Bun has no DOM here, so a small stand-in document carries the root attribute, the
// selection and the listeners; EventTarget and Event are Bun's own.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { captureDrag, DRAG_ATTR, isDragLocked } from '../src/lib/dragLock';

class FakeRoot { attrs = new Map<string, string>(); setAttribute(k: string, v: string) { this.attrs.set(k, v); } removeAttribute(k: string) { this.attrs.delete(k); } hasAttribute(k: string) { return this.attrs.has(k); } }
class FakeEl extends EventTarget { captured: number[] = []; setPointerCapture(id: number) { this.captured.push(id); } }

let root: FakeRoot;
let ranges: number;
const g = globalThis as Record<string, unknown>;
const saved = { document: g.document, addEventListener: g.addEventListener, removeEventListener: g.removeEventListener };
const win = new EventTarget();

beforeEach(() => {
  root = new FakeRoot();
  ranges = 0;
  const doc = new EventTarget() as EventTarget & Record<string, unknown>;
  doc.documentElement = root;
  doc.getSelection = () => ({ get rangeCount() { return ranges; }, get isCollapsed() { return ranges === 0; }, removeAllRanges: () => { ranges = 0; } });
  g.document = doc;
  g.addEventListener = win.addEventListener.bind(win);
  g.removeEventListener = win.removeEventListener.bind(win);
});
afterEach(() => {
  // a test that fails mid-drag must not leave the lock held for the next one
  win.dispatchEvent(new Event('blur'));
  expect(isDragLocked()).toBe(false);
  Object.assign(g, saved);
});

const pointer = (type: string, pointerId = 1) => Object.assign(new Event(type, { cancelable: true }), { pointerId });
const down = (el: FakeEl, pointerId = 1) => ({ pointerId, currentTarget: el });
const locked = () => root.hasAttribute(DRAG_ATTR);
const selectStart = () => { const e = new Event('selectstart', { cancelable: true }); (g.document as EventTarget).dispatchEvent(e); return e.defaultPrevented; };

describe('the drag lock is set and released', () => {
  test('pointerdown takes capture and marks <html>; pointerup lets go', () => {
    const el = new FakeEl();
    captureDrag(down(el, 7));
    expect(el.captured).toEqual([7]);
    expect(locked()).toBe(true);
    win.dispatchEvent(pointer('pointerup', 7));
    expect(locked()).toBe(false);
  });

  test('pointercancel lets go', () => {
    captureDrag(down(new FakeEl()));
    win.dispatchEvent(pointer('pointercancel'));
    expect(locked()).toBe(false);
  });

  test('lost pointer capture lets go', () => {
    const el = new FakeEl();
    captureDrag(down(el));
    el.dispatchEvent(pointer('lostpointercapture'));
    expect(locked()).toBe(false);
  });

  test('the window losing focus lets go (a drag that ends outside the page)', () => {
    captureDrag(down(new FakeEl()));
    win.dispatchEvent(new Event('blur'));
    expect(locked()).toBe(false);
  });

  test('another pointer lifting does not end this drag; two drags release only when both end', () => {
    captureDrag(down(new FakeEl(), 1));
    captureDrag(down(new FakeEl(), 2));
    win.dispatchEvent(pointer('pointerup', 3));
    expect(locked()).toBe(true);
    win.dispatchEvent(pointer('pointerup', 1));
    expect(locked()).toBe(true);
    win.dispatchEvent(pointer('pointerup', 2));
    expect(locked()).toBe(false);
  });

  test('release is safe to call twice, and onRelease runs once', () => {
    let n = 0;
    const release = captureDrag(down(new FakeEl()), { onRelease: () => { n += 1; } });
    release(); release();
    win.dispatchEvent(pointer('pointerup'));
    expect(n).toBe(1);
    expect(locked()).toBe(false);
  });

  test('capture: false holds the lock without taking the pointer', () => {
    const el = new FakeEl();
    captureDrag(down(el), { capture: false });
    expect(el.captured).toEqual([]);
    expect(locked()).toBe(true);
    win.dispatchEvent(pointer('pointerup'));
    expect(locked()).toBe(false);
  });
});

describe('selection is cleared and refused during a drag', () => {
  test('a selection already made is cleared when the drag starts', () => {
    ranges = 1;
    captureDrag(down(new FakeEl()));
    expect(ranges).toBe(0);
  });

  test('a selection a webview still makes during the drag is cleared (selectionchange), and kept after', () => {
    captureDrag(down(new FakeEl()));
    ranges = 1;
    (g.document as EventTarget).dispatchEvent(new Event('selectionchange'));
    expect(ranges).toBe(0);
    win.dispatchEvent(pointer('pointerup'));
    ranges = 1;
    (g.document as EventTarget).dispatchEvent(new Event('selectionchange'));
    expect(ranges).toBe(1);
  });

  test('a new selection is refused while the drag is live, and allowed again after', () => {
    expect(selectStart()).toBe(false);
    captureDrag(down(new FakeEl()));
    expect(selectStart()).toBe(true);
    win.dispatchEvent(pointer('pointerup'));
    expect(selectStart()).toBe(false);
  });
});
