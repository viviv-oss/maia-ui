// maia-ui tests for ResizeGrip, Collapsible's header actions and the ColorPicker row (new in maia-ui, not in merope; on merope's prefs
// dividers @ snapshot/flow-engine): keys grow away from the panel, ends and reset, a named separator with its value.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import { readFileSync } from 'node:fs';

describe('gripKey', () => {
  test('arrows away from the panel grow it, toward it shrink it; Shift moves four steps', () => {
    expect(ui.gripKey('ArrowUp', 300, 'top', 100, 600)).toBe(316);
    expect(ui.gripKey('ArrowDown', 300, 'top', 100, 600)).toBe(284);
    expect(ui.gripKey('ArrowUp', 300, 'top', 100, 600, true)).toBe(364);
    expect(ui.gripKey('ArrowRight', 300, 'right', 100, 600)).toBe(316);
    expect(ui.gripKey('ArrowLeft', 300, 'left', 100, 600)).toBe(316);
  });
  test('clamped; Home and End go to the ends; Enter resets; other keys do nothing', () => {
    expect(ui.gripKey('ArrowUp', 595, 'top', 100, 600)).toBe(600);
    expect(ui.gripKey('Home', 300, 'top', 100, 600)).toBe(100);
    expect(ui.gripKey('End', 300, 'top', 100, 600)).toBe(600);
    expect(ui.gripKey('Enter', 300, 'top', 100, 600, false, 16, 400)).toBe(400);
    expect(ui.gripKey('Enter', 300, 'top', 100, 600)).toBe(null);
    expect(ui.gripKey('a', 300, 'top', 100, 600)).toBe(null);
  });
  test('a max under the min keeps the min (a very short window)', () => {
    expect(ui.clampSize(500, 200, 150)).toBe(200);
  });
});

describe('gripLight', () => {
  const pill = { left: 100, top: 200, width: 6, height: 40 };
  test('a vertical pill follows the pointer along its height, brightest on it', () => {
    expect(ui.gripLight(pill, 103, 220, 96, true)).toEqual({ at: 0.5, on: 1 });
    expect(ui.gripLight(pill, 103, 200, 96, true).at).toBe(0);
    expect(ui.gripLight(pill, 400, 220, 96, true).on).toBe(0);
  });
  test('a horizontal pill follows x and fades with distance', () => {
    const bar = { left: 100, top: 200, width: 40, height: 6 };
    expect(ui.gripLight(bar, 120, 203, 96, false)).toEqual({ at: 0.5, on: 1 });
    expect(ui.gripLight(bar, 120, 251, 96, false).on).toBeCloseTo(0.5, 3);
  });
});

describe('ResizeGrip', () => {
  test('a focusable separator named for what it resizes, with its value', () => {
    const html = renderToStaticMarkup(<ui.ResizeGrip label="Resize the settings" edge="top" value={400} min={200} max={700} onChange={() => {}} defaultValue={400} controls="dock" />);
    expect(html).toContain('role="separator"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('aria-label="Resize the settings"');
    expect(html).toContain('aria-valuenow="400"');
    expect(html).toContain('aria-controls="dock"');
    expect(html).toContain('data-edge="top"');
  });
});

describe('Collapsible actions', () => {
  test('header buttons sit beside the toggle, never inside it', () => {
    const html = renderToStaticMarkup(<ui.Collapsible title="Look" defaultOpen actions={<ui.IconButton size="sm" aria-label="Pop out">↗</ui.IconButton>}><p>x</p></ui.Collapsible>);
    expect(html).toMatch(/<\/button><span class="collapsible-actions"><button[^>]*aria-label="Pop out"/);
  });
});

describe('ColorPicker row', () => {
  test('swatch · name · the whole hex in one button, with trailing things beside it', () => {
    const html = renderToStaticMarkup(<ui.ColorPicker label="Second colour" value="#04110b" onChange={() => {}} trailing={<ui.IconButton size="sm" aria-label="Lock">L</ui.IconButton>} />);
    expect(html).toContain('class="maia-color-row"');
    expect(html).toContain('<span class="maia-color-value">#04110B</span>');
    expect(html).toContain('title="Second colour #04110B"');
    expect(html).toMatch(/<\/button><span class="maia-color-trailing"><button[^>]*aria-label="Lock"/);
  });
});

describe('rings and hovers that a host page cannot spoil', () => {
  const css = (f: string) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
  test("a collapsible header never takes a page's button:hover fill", () => {
    expect(css('extras.css')).toContain('.collapsible-heading .collapsible-head:hover');
  });
  test('an open collapsible leaves room for focus rings at its edges', () => {
    expect(css('extras.css')).toMatch(/\.collapsible-body\[data-open="true"\] > div \{ overflow-clip-margin: 6px; \}/);
  });
  test('the XY pad and filmstrip tiles draw their keyboard ring inside, so no scroller clips it', () => {
    expect(css('glass.css')).toMatch(/\.xy-field:focus-visible \{[^}]*inset/);
    expect(css('pane-tools.css')).toMatch(/\.filmstrip-item:focus-visible \{[^}]*box-shadow: var\(--focus-ring-inset\)/);
  });
  test('the resize grip shows focus on its bar, never an outline on its hit strip', () => {
    expect(css('resize-grip.css')).toContain('.resize-grip:focus-visible { outline: none; }');
  });
});

describe('drag-out grip', () => {
  test('hover lights the dots with no box behind them, and its ring is inset', () => {
    const css = readFileSync(new URL('../src/styles/sandbox.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.drag-out-grip:hover, \.drag-out-grip:active, \.drag-out-grip\[data-dragging\] \{[^}]*background: none/);
    expect(css).toMatch(/\.drag-out-grip:focus-visible \{[^}]*box-shadow: var\(--focus-ring-inset\)/);
  });
});

describe('handles carry the accent', () => {
  const css = (f: string) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
  test('every handle reads --handle-1..3, falling back to the divider colours, then the accent', () => {
    for (const f of ['sandbox.css', 'resize-grip.css', 'panel-layer.css']) {
      expect(css(f)).toContain('--_h1: var(--handle-1, var(--divider-light, var(--accent, #8fb3ff)))');
      expect(css(f)).toContain('--_h3: var(--handle-3, var(--divider-light-3, var(--_h2)))');
    }
  });
  test('the resize pill is a filled gradient with no outline mask, melded at the ends, with a pointer spotlight', () => {
    const grip = css('resize-grip.css');
    expect(grip).toContain('linear-gradient(90deg, transparent, var(--_h1) 16%, var(--_h2) 50%, var(--_h3) 84%, transparent)');
    expect(grip).toContain('linear-gradient(180deg, transparent, var(--_h1) 16%, var(--_h2) 50%, var(--_h3) 84%, transparent)');
    expect(grip).toContain('--grip-at');
    expect(grip).toContain('--grip-on');
    expect(grip).not.toContain('mask-composite');
    expect(grip).not.toContain('ghost pill');
  });
  test('dragging grows a line by transform only, and reduced motion drops the animation', () => {
    expect(css('resize-grip.css')).toContain('.resize-grip[data-dragging]::after { transform: none; }');
    expect(css('sandbox.css')).toContain('.drag-out-grip:is(:active, [data-dragging])::after { animation: drag-out-shimmer');
    expect(css('sandbox.css')).not.toContain('--handle-line');
    expect(css('panel-layer.css')).toContain('.float-panel[data-dragging] .float-panel-head::after { transform: scaleX(1); }');
    for (const f of ['sandbox.css', 'resize-grip.css', 'panel-layer.css']) expect(css(f)).toContain('prefers-reduced-motion: reduce');
  });
});
