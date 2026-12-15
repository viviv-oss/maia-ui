// Caption: the parts and what a screen reader hears, contrast over any picture, the reduced-motion path, the live
// region, and the kept options.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { CAPTION_BACKING, Caption, captionParts, captionReadMs, captionSpoken, createCaptionStore } from '../src/components/Caption';
import { contrast } from '../src/theme/colour';

const LINE = 'Every set starts with the same 21.2 KB first load; picking one adds 2.2 KB to 18.5 KB more.';
const css = readFileSync(`${import.meta.dir}/../src/styles/caption.css`, 'utf8');

describe('Caption', () => {
  test('numbers with units are set apart, and the parts join back into the line', () => {
    const parts = captionParts(LINE);
    expect(parts.map((p) => p.text).join('')).toBe(LINE);
    expect(parts.filter((p) => p.kind === 'num').map((p) => p.text)).toEqual(['21.2 KB', '2.2 KB', '18.5 KB']);
    expect(captionParts('16.9 ms at 60 fps, -12 dBFS').filter((p) => p.kind === 'num').map((p) => p.text)).toEqual(['16.9 ms', '60 fps', '12 dBFS']);
  });
  test('a screen reader hears units in words', () => {
    expect(captionSpoken('adds 2.2 KB in 16.9 ms')).toBe('adds 2.2 kilobytes in 16.9 milliseconds');
  });
  test('a polite, atomic live region with the spoken line; the drawn words are hidden from it', () => {
    const h = renderToStaticMarkup(<Caption text={LINE} />);
    expect(h).toContain('role="status"'); expect(h).toContain('aria-live="polite"'); expect(h).toContain('aria-atomic="true"');
    expect(h).toContain('<span class="caption-sr">Every set starts with the same 21.2 kilobytes first load');
    expect(h).toContain('class="caption-line" aria-hidden="true"');
  });
  test('words drift in one after another; whole (and reduced motion, Calm, Performance) has no per-word delay', () => {
    const words = renderToStaticMarkup(<Caption text="One two 3 KB" />);
    expect(words).toContain('data-reveal="words"'); expect(words).toContain('--i:2');
    const whole = renderToStaticMarkup(<Caption text="One two 3 KB" reveal="whole" />);
    expect(whole).toContain('data-reveal="whole"'); expect(whole).not.toContain('--i');
    expect(css).toMatch(/\.caption\[data-reveal="words"\] \.caption-w \{ animation:/);
    for (const q of ['@media (prefers-reduced-motion: reduce) { .caption .caption-w { animation: none; }', 'html[data-motion="reduce"] .caption .caption-w', 'html[data-calm="on"] .caption .caption-w', 'html[data-performance="on"] .caption .caption-w']) expect(css).toContain(q);
  });
  test('text and number colours reach 4.5:1 on the backing over a white picture, glass and solid alike', () => {
    expect(css).toContain(`--caption-backing: ${CAPTION_BACKING.glass}`); expect(css).toContain(`--caption-solid: ${CAPTION_BACKING.solid}`);
    const a = 0.9, hex = (cs: number[]) => '#' + cs.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
    const over = hex([9, 9, 11].map((c) => c * a + 255 * (1 - a))); // the glass composited over a white picture
    for (const bg of [over, hex([9, 9, 11])]) for (const fg of ['#f6f6f3', '#8fb3ff', '#7cf3ff', '#a99bff']) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  test('larger text and a solid backing, from the kept options or the props', () => {
    const mem = new Map<string, string>(), store = createCaptionStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) });
    expect(store.get()).toEqual({ larger: false, solid: false });
    store.set({ larger: true }); expect(JSON.parse(mem.get('maia:captions')!)).toEqual({ larger: true, solid: false });
    const h = renderToStaticMarkup(<Caption text="x" larger solid />);
    expect(h).toContain('data-size="larger"'); expect(h).toContain('data-backing="solid"');
    expect(css).toMatch(/\.caption\[data-size="larger"\] \{ font-size: [\d.]+rem; \}/); // rem: follows the reader's text size
  });
  test('time to read grows with the words', () => {
    expect(captionReadMs('one two three')).toBe(2000); expect(captionReadMs(LINE)).toBeGreaterThan(6000);
  });
});
