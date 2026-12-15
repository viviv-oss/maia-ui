// Equalizer: three decorative bars, hidden from screen readers, with the bounce loop and its Reduce Motion stop in CSS.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

describe('Equalizer', () => {
  test('three bars in one span, hidden from screen readers', () => {
    const out = renderToStaticMarkup(<ui.Equalizer />);
    expect(out).toBe('<span class="equalizer" aria-hidden="true"><i></i><i></i><i></i></span>');
  });

  test('the bars loop out of step, and the global Reduce Motion rule stops every loop', () => {
    const css = readFileSync(join(import.meta.dir, 'equalizer.css'), 'utf8');
    expect(css).toContain('animation: equalize 0.85s ease-in-out infinite alternate');
    expect(css).toContain('@keyframes equalize');
    expect(css.match(/animation-delay/g)?.length).toBe(2);
    const comfort = readFileSync(join(import.meta.dir, '../../styles/comfort.css'), 'utf8');
    expect(comfort).toMatch(/html\[data-motion="reduce"\] \*[^{]*\{[^}]*animation-iteration-count: 1 !important/);
  });
});
