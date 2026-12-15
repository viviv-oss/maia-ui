// HScroll is new in maia-ui (15 Dec 2026). Tests: which sides hide content (with slack and broken sizes), how far an
// arrow scrolls and how (smooth, or a jump with reduced motion), the markup (a labelled focusable region on ScrollArea,
// arrows out of the tab order while nothing is hidden, class names), and the stylesheet's hidden-arrow and
// reduced-motion paths.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { HSCROLL_SLACK, HScroll, hscrollAmount, hscrollBy, hscrollEdges, hscrollSameEdges } from '../src/components/HScroll';

const css = readFileSync(`${import.meta.dir}/../src/styles/hscroll.css`, 'utf8');
const cards = Array.from({ length: 8 }, (_, i) => <div key={i}>Card {i + 1}</div>);

describe('hscrollEdges', () => {
  test('content that fits hides nothing', () => {
    expect(hscrollEdges(0, 600, 600)).toEqual({ left: false, right: false });
    expect(hscrollEdges(0, 600, 400)).toEqual({ left: false, right: false });
  });
  test('at the start only the right hides content; in the middle both; at the end only the left', () => {
    expect(hscrollEdges(0, 600, 1800)).toEqual({ left: false, right: true });
    expect(hscrollEdges(500, 600, 1800)).toEqual({ left: true, right: true });
    expect(hscrollEdges(1200, 600, 1800)).toEqual({ left: true, right: false });
  });
  test('a few pixels of slack on both sides absorb sub-pixel widths', () => {
    expect(hscrollEdges(HSCROLL_SLACK, 600, 1800).left).toBe(false);
    expect(hscrollEdges(HSCROLL_SLACK + 1, 600, 1800).left).toBe(true);
    expect(hscrollEdges(1200 - HSCROLL_SLACK, 600, 1800).right).toBe(false);
    expect(hscrollEdges(1200 - HSCROLL_SLACK - 1, 600, 1800).right).toBe(true);
    expect(hscrollEdges(0, 600, 603)).toEqual({ left: false, right: false });
    expect(hscrollEdges(10, 600, 1800, 20).left).toBe(false);
  });
  test('broken sizes count as nothing hidden', () => {
    for (const bad of [NaN, Infinity, -1]) {
      expect(hscrollEdges(bad, 600, 1800)).toEqual({ left: false, right: false });
      expect(hscrollEdges(0, bad, 1800)).toEqual({ left: false, right: false });
      expect(hscrollEdges(0, 600, bad)).toEqual({ left: false, right: false });
    }
  });
  test('same edges compares both sides', () => {
    expect(hscrollSameEdges({ left: true, right: false }, { left: true, right: false })).toBe(true);
    expect(hscrollSameEdges({ left: true, right: false }, { left: true, right: true })).toBe(false);
    expect(hscrollSameEdges({ left: false, right: true }, { left: true, right: true })).toBe(false);
  });
});

describe('scrolling by an arrow', () => {
  test('most of a page, signed by direction, in whole pixels', () => {
    expect(hscrollAmount(600, 0.85, 1)).toBe(510);
    expect(hscrollAmount(600, 0.85, -1)).toBe(-510);
    expect(hscrollAmount(333, 0.5, 1)).toBe(167);
  });
  test('the step is clamped to 0.1..1 and falls back on a broken one', () => {
    expect(hscrollAmount(600, 3, 1)).toBe(600);
    expect(hscrollAmount(600, 0, 1)).toBe(60);
    expect(hscrollAmount(600, NaN, 1)).toBe(510);
    expect(hscrollAmount(-50, 0.85, 1)).toBe(0);
  });
  test('smooth by default; reduced motion jumps instead', () => {
    const calls: ScrollToOptions[] = [];
    const el = { clientWidth: 600, scrollBy: ((o: ScrollToOptions) => void calls.push(o)) as HTMLElement['scrollBy'] };
    hscrollBy(el, 0.5, 1, false);
    hscrollBy(el, 0.5, -1, false);
    hscrollBy(el, 0.85, 1, true);
    expect(calls).toEqual([{ left: 300, behavior: 'smooth' }, { left: -300, behavior: 'smooth' }, { left: 510, behavior: 'auto' }]);
  });
});

describe('HScroll markup', () => {
  test('a labelled, focusable horizontal region on ScrollArea, holding the children in a row', () => {
    const h = renderToStaticMarkup(<HScroll label="Recent files">{cards}</HScroll>);
    expect(h).toContain('class="scroll-area"');
    expect(h).toMatch(/class="scroll-view" data-direction="horizontal" role="region" aria-label="Recent files" tabindex="0"/);
    expect(h).toContain('<div class="hscroll-track"><div>Card 1</div>');
    expect(h).toContain('Card 8');
  });
  test('the default label names the region', () => {
    expect(renderToStaticMarkup(<HScroll>{cards}</HScroll>)).toContain('aria-label="Scrollable content"');
  });
  test('arrows are maia IconButtons, hidden and out of the tab order while nothing is hidden', () => {
    const h = renderToStaticMarkup(<HScroll>{cards}</HScroll>);
    expect(h).not.toContain('data-can-');
    for (const name of ['Scroll left', 'Scroll right']) {
      const btn = h.match(new RegExp(`<button[^>]*aria-label="${name}"[^>]*>`))![0];
      expect(btn).toContain('class="icon-button btn-sm hscroll-arrow"');
      expect(btn).toContain('tabindex="-1"');
      expect(btn).toContain('aria-hidden="true"');
      expect(btn).toContain('type="button"');
    }
  });
  test('class names go on the wrapper and the row', () => {
    const h = renderToStaticMarkup(<HScroll className="lane" trackClassName="lane-track">{cards}</HScroll>);
    expect(h).toMatch(/^<div class="hscroll lane"/);
    expect(h).toContain('class="hscroll-track lane-track"');
  });
  test('fade passes through to ScrollArea', () => {
    expect(renderToStaticMarkup(<HScroll>{cards}</HScroll>)).toContain('data-fade="true"');
    expect(renderToStaticMarkup(<HScroll fade={false}>{cards}</HScroll>)).not.toContain('data-fade');
  });
});

describe('HScroll styles', () => {
  test('an arrow shows only on a side that hides content', () => {
    expect(css).toMatch(/\.hscroll-arrow\.icon-button \{[^}]*opacity: 0; pointer-events: none;/);
    expect(css).toContain('.hscroll[data-can-left] .hscroll-arrow[data-side="left"],\n.hscroll[data-can-right] .hscroll-arrow[data-side="right"] { opacity: 1; pointer-events: auto; transform: none; }');
  });
  test('focus wears the holo spectrum edge; forced colours get a system outline', () => {
    expect(css).toMatch(/\.hscroll-arrow\.icon-button:focus-visible \{[^}]*var\(--_hs-edge\) border-box/);
    expect(css).toContain('.hscroll:has(.scroll-view:focus-visible)::after { opacity: 1; }');
    expect(css).toContain('outline: 2px solid Highlight');
  });
  test('reduced motion, Calm and Performance: nothing moves', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .hscroll-arrow.icon-button, .hscroll::after { transition: none; transform: none; } }');
    expect(css).toContain('html:is([data-motion="reduce"], [data-calm="on"], [data-performance="on"]) .hscroll-arrow.icon-button');
  });
  test('motion uses the maia ease; no own colours outside token fallbacks', () => {
    expect(css).toContain('var(--ease)');
    const bare = css.replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, '').match(/#[0-9a-f]{3,8}\b/gi);
    expect(bare).toBeNull();
  });
});
