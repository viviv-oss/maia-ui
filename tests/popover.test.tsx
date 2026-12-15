// Popover is new in maia-ui (15 Dec 2026). Tests: where it goes (below, flipped above, clamped, scrolling when it fits
// neither side), what closes it (a press outside, Escape caught before anything underneath), focus kept on the anchor,
// the markup outside a browser, and the stylesheet's quiet paths.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  POPOVER_EDGE, POPOVER_GAP, POPOVER_MIN_ROOM, Popover, placePopover, popoverHoldsFocus, popoverKey, samePopoverPlace, watchPopover, type PopoverCloseReason,
} from '../src/components/Popover';

const css = readFileSync(`${import.meta.dir}/../src/styles/popover.css`, 'utf8');
const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height });
const view = { width: 1000, height: 800 };
const opts = { maxHeight: 320, matchWidth: true };

describe('placePopover', () => {
  test('sits below the anchor, a gap away, at its left edge and width', () => {
    expect(placePopover(box(100, 100, 200, 30), 150, 0, view, opts)).toEqual({ left: 100, top: 130 + POPOVER_GAP, width: 200, maxHeight: 320, above: false });
  });
  test('flips above when there is no room below', () => {
    const p = placePopover(box(100, 700, 200, 30), 200, 0, view, opts);
    expect(p.above).toBe(true);
    expect(p.top).toBe(700 - POPOVER_GAP - 202); // content + the 1px border top and bottom
    expect(p.maxHeight).toBe(320);
  });
  test('stays below when it fits, even with more room above', () => {
    expect(placePopover(box(100, 500, 200, 30), 100, 0, view, opts).above).toBe(false);
  });
  test('opens above when asked, and still flips below when above has no room', () => {
    const up = placePopover(box(100, 400, 200, 30), 100, 0, view, { ...opts, prefer: 'above' });
    expect(up).toMatchObject({ above: true, top: 400 - POPOVER_GAP - 102 });
    expect(placePopover(box(100, 20, 200, 30), 100, 0, view, { ...opts, prefer: 'above' }).above).toBe(false);
  });
  test('fits neither side: the roomier side, at that height, and it scrolls', () => {
    const p = placePopover(box(0, 200, 100, 30), 900, 0, view, { maxHeight: 1000, matchWidth: true });
    expect(p.above).toBe(false);
    expect(p.top).toBe(230 + POPOVER_GAP);
    expect(p.maxHeight).toBe(800 - 230 - POPOVER_GAP - POPOVER_EDGE);
    const q = placePopover(box(0, 600, 100, 30), 900, 0, view, { maxHeight: 1000, matchWidth: true });
    expect(q.above).toBe(true);
    expect(q.maxHeight).toBe(600 - POPOVER_GAP - POPOVER_EDGE);
  });
  test('never squeezes the room below the minimum', () => {
    expect(placePopover(box(0, 10, 100, 30), 500, 0, { width: 1000, height: 100 }, opts).maxHeight).toBe(POPOVER_MIN_ROOM);
  });
  test('without matchWidth the width is at least the content width, and never wider than the viewport', () => {
    expect(placePopover(box(10, 10, 80, 30), 100, 240, view, { ...opts, matchWidth: false }).width).toBe(240);
    expect(placePopover(box(10, 10, 300, 30), 100, 240, view, { ...opts, matchWidth: false }).width).toBe(300);
    const wide = placePopover(box(0, 10, 80, 30), 100, 2000, view, { ...opts, matchWidth: false });
    expect(wide).toMatchObject({ width: 1000 - 2 * POPOVER_EDGE, left: POPOVER_EDGE });
  });
  test('is clamped inside the viewport horizontally', () => {
    expect(placePopover(box(900, 10, 80, 30), 100, 240, view, { ...opts, matchWidth: false }).left).toBe(1000 - 240 - POPOVER_EDGE);
    expect(placePopover(box(-50, 10, 80, 30), 100, 0, view, opts).left).toBe(POPOVER_EDGE);
  });
  test('align end lines its right edge up with the anchor\'s', () => {
    const p = placePopover(box(500, 10, 100, 30), 100, 240, view, { ...opts, matchWidth: false, align: 'end' });
    expect(p.left + p.width).toBe(600);
  });
  test('samePopoverPlace compares every field', () => {
    const p = placePopover(box(100, 100, 200, 30), 150, 0, view, opts);
    expect(samePopoverPlace(null, p)).toBe(false);
    expect(samePopoverPlace({ ...p }, p)).toBe(true);
    expect(samePopoverPlace({ ...p, top: p.top + 1 }, p)).toBe(false);
    expect(samePopoverPlace({ ...p, above: !p.above }, p)).toBe(false);
  });
});

describe('closing', () => {
  const setup = (ownsKey?: (e: Event) => boolean) => {
    const win = new EventTarget(), doc = new EventTarget(), inner = new WeakSet<Event>(), calls: PopoverCloseReason[] = [];
    const stop = watchPopover(win, doc, (e) => inner.has(e), (r) => calls.push(r), ownsKey);
    const press = (isInside: boolean) => { const e = new Event('pointerdown'); if (isInside) inner.add(e); doc.dispatchEvent(e); };
    const key = (k: string) => { let stopped = false; const e = Object.assign(new Event('keydown'), { key: k }); e.stopPropagation = () => { stopped = true; }; win.dispatchEvent(e); return stopped; };
    return { calls, stop, press, key };
  };
  test('a press outside closes it with reason "outside"', () => {
    const s = setup();
    s.press(false);
    expect(s.calls).toEqual(['outside']);
  });
  test('a press inside it, or on its anchor (the anchor toggles it), keeps it open', () => {
    const s = setup();
    s.press(true);
    expect(s.calls).toEqual([]);
  });
  test('Escape closes it with reason "escape" and is stopped before anything underneath', () => {
    const s = setup();
    expect(s.key('Escape')).toBe(true);
    expect(s.calls).toEqual(['escape']);
  });
  test('other keys pass through untouched', () => {
    const s = setup();
    expect(s.key('a')).toBe(false);
    expect(s.key('Enter')).toBe(false);
    expect(s.calls).toEqual([]);
  });
  test('Escape with focus inside the layer is left to the layer\'s own handler', () => {
    const s = setup(() => true);
    expect(s.key('Escape')).toBe(false);
    expect(s.calls).toEqual([]);
    s.stop();
  });
  test('only the newest open popover answers Escape; the older one answers again once it closes', () => {
    const win = new EventTarget(), doc = new EventTarget(), outer: PopoverCloseReason[] = [], inner: PopoverCloseReason[] = [];
    const stopOuter = watchPopover(win, doc, () => true, (r) => outer.push(r));
    const stopInner = watchPopover(win, doc, () => true, (r) => inner.push(r));
    win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    expect(inner).toEqual(['escape']); expect(outer).toEqual([]);
    stopInner();
    win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    expect(outer).toEqual(['escape']);
    stopOuter();
  });
  test('popoverKey: Escape inside closes and stops; one a control inside already used only stops', () => {
    const ev = (key: string, used = false) => { const e = { key, defaultPrevented: used, stopped: false, stopPropagation() { e.stopped = true; } }; return e; };
    const calls: PopoverCloseReason[] = [];
    const a = ev('Escape');
    expect(popoverKey(a, (r) => calls.push(r))).toBe(true); expect(a.stopped).toBe(true);
    const b = ev('Escape', true);
    expect(popoverKey(b, (r) => calls.push(r))).toBe(false); expect(b.stopped).toBe(true);
    const c = ev('ArrowDown');
    expect(popoverKey(c, (r) => calls.push(r))).toBe(false); expect(c.stopped).toBe(false);
    expect(calls).toEqual(['escape']);
  });
  test('stops listening once cleaned up', () => {
    const s = setup();
    s.key('Escape');
    s.stop();
    s.key('Escape');
    s.press(false);
    expect(s.calls).toEqual(['escape']);
  });
});

describe('focus', () => {
  test('a press on the layer keeps focus on the anchor; a field inside still takes it', () => {
    const at = (match: boolean) => ({ closest: (s: string) => (match && s.includes('input') ? {} : null) });
    expect(popoverHoldsFocus(at(false))).toBe(true);
    expect(popoverHoldsFocus(at(true))).toBe(false);
    expect(popoverHoldsFocus(null)).toBe(true);
  });
});

describe('Popover markup', () => {
  const anchor = { current: null };
  test('renders nothing while closed', () => {
    expect(renderToStaticMarkup(<Popover open={false} anchor={anchor} onClose={() => {}}><span>Inside</span></Popover>)).toBe('');
  });
  test('open: a named dialog by default, hidden until it has been measured', () => {
    const h = renderToStaticMarkup(<Popover open anchor={anchor} onClose={() => {}} label="Details" id="pop"><span>Inside</span></Popover>);
    expect(h).toContain('role="dialog"'); expect(h).toContain('aria-label="Details"'); expect(h).toContain('id="pop"');
    expect(h).toContain('class="popover"'); expect(h).toContain('tabindex="-1"');
    expect(h).toContain('data-placed="false"'); expect(h).toContain('visibility:hidden');
    expect(h).toContain('<span>Inside</span>');
  });
  test('takes a role and a class', () => {
    const h = renderToStaticMarkup(<Popover open anchor={anchor} onClose={() => {}} role="listbox" className="picker"><span /></Popover>);
    expect(h).toContain('role="listbox"'); expect(h).toContain('class="popover picker"');
  });
});

describe('popover.css', () => {
  test('a still path for reduced motion, Calm and Performance mode', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .popover { animation: none; } }');
    for (const q of ['html[data-motion="reduce"] .popover', 'html[data-calm="on"] .popover', 'html[data-performance="on"] .popover']) expect(css).toContain(q);
  });
  test('the spectrum edge faces the anchor, and the colours are tokens', () => {
    expect(css).toContain('.popover[data-side="above"]::before');
    expect(css).toContain('var(--popover-edge,');
    expect(css).toMatch(/border: 1px solid var\(--surface-raised-border\)/); // the raised level of the surface scale
    // every literal colour is only a fallback inside var()
    for (const line of css.split('\n')) if (/#[0-9a-f]{3,6}\b/i.test(line) && !/^\s*\/\*/.test(line)) expect(line).toMatch(/var\(--[\w-]+, [^)]*#[0-9a-f]{3,6}/i);
  });
  test('reduce transparency, more contrast and forced colours', () => {
    expect(css).toContain('html[data-transparency="reduce"] .popover');
    expect(css).toContain('html[data-contrast="more"] .popover');
    expect(css).toContain('@media (forced-colors: active)');
  });
});
