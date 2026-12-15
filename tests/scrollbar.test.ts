// maia-ui tests for the shared scrollbar and the panel close button: in the bundle, zero specificity so parts that hide
// their bar still win, a -webkit- fallback, and a close button drawn without inherited padding, with hover and focus.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const styles = join(import.meta.dir, '..', 'src/styles');
const read = (f: string) => readFileSync(join(styles, f), 'utf8');

describe('scrollbar.css', () => {
  const css = read('scrollbar.css');
  test('is in the bundle', () => expect(read('index.css')).toContain('@import "./scrollbar.css";'));
  test('thin, themed, and at zero specificity', () => {
    expect(css).toMatch(/:where\(html, html \*\) \{ scrollbar-width: thin; scrollbar-color: var\(--scroll-thumb/);
    expect(css).not.toMatch(/^\s*\*\s*\{/m);
  });
  test('Safari gets -webkit- bars with a rounded thumb, and forced colours get the system ones', () => {
    expect(css).toContain('@supports not (scrollbar-color: auto)');
    expect(css).toMatch(/::-webkit-scrollbar-thumb \{[^}]*border-radius: 999px/);
    expect(css).toContain('@media (forced-colors: active)');
  });
});

describe('panel close button', () => {
  const css = read('panel-layer.css');
  test('no inherited padding or line box, so the X sits dead centre', () => {
    expect(css).toMatch(/\X/);
  });
  test('hover changes colour only: a steady 32 px hit area, no transform or size change (no jitter)', () => {
    expect(css).toMatch(/\.float-panel-close, \.panel-tab-close \{[^}]*width: 32px; height: 32px;/);
    const hover = [...css.matchAll(/[^}]*close[^{]*:hover[^{]*\{([^}]*)\}/g)].map((m) => m[1]).join(' ');
    expect(hover).not.toMatch(/transform|width|height|margin|padding|inset/);
  });
  test('a clear hover, press and focus ring', () => {
    expect(css).toContain('.float-panel-close:hover::before, .panel-tab-close:hover::before');
    expect(css).toContain('.float-panel-close:active::before, .panel-tab-close:active::before');
    expect(css).toMatch(/\.float-panel-close:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--focus/);
  });
});
