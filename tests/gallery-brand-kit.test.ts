// maia-ui tests for the Playground's brand kit page (gallery/brand-kit.tsx): its folder sits first in the library and
// is wide, the page renders server-side with all nine parts, every swatch reads a token through a fallback chain, and
// the helpers behind it (var chains, readable values, the ease curve, the icon list) do what they say.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as maia from '../src/index';
import * as lib from '../gallery/library';
import * as kit from '../gallery/brand-kit-model';
import { BrandKitSection } from '../gallery/brand-kit';

const main = readFileSync(join(import.meta.dir, '../gallery/main.tsx'), 'utf8');
const block = main.slice(main.indexOf('const SECTIONS'), main.indexOf('] as const).map', main.indexOf('const SECTIONS')));
const ids = [...block.matchAll(/\['(\w+)', \w+\],/g)].map((m) => m[1]!);
const entries = lib.libEntries(ids);
const css = readFileSync(join(import.meta.dir, '../gallery/brand-kit.css'), 'utf8');

describe('the Brand kit folder', () => {
  test('is the first folder, above Foundations, and holds the brand kit card', () => {
    expect(lib.FOLDERS[0]!.id).toBe('brand-kit');
    expect(lib.FOLDERS[0]!.label).toBe('Brand kit');
    expect(lib.FOLDERS[1]!.id).toBe('foundations');
    expect(ids).toContain('BrandKitSection');
    expect(lib.FOLDER_OF.BrandKitSection).toBe('brand-kit');
  });
  test('sits first in the tree (after Compose) and first in the stepping order', () => {
    const tree = lib.libraryTree(entries);
    expect(tree[1]!.id).toBe(lib.folderNode('brand-kit'));
    expect(tree[1]!.children!.map((c) => c.label)).toEqual(['Brand kit']);
    expect(lib.treeOrder(entries)[0]!.id).toBe('BrandKitSection');
  });
  test('is wide, and its page has an address', () => {
    expect(lib.WIDE_CARDS.has('BrandKitSection')).toBe(true);
    const e = entries.find((x) => x.id === 'BrandKitSection')!;
    expect(e.wide).toBe(true);
    expect(lib.nodeHash(lib.itemNode(e.slug), entries)).toBe('#lib/brand-kit/brand-kit');
  });
});

describe('the page, rendered on the server', () => {
  const html = renderToStaticMarkup(createElement(BrandKitSection));
  test('renders all nine parts, in order', () => {
    const at = kit.KIT_PARTS.map((p) => html.indexOf(`id="bk-${p.id}"`));
    for (const i of at) expect(i).toBeGreaterThan(-1);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
  test('the cover has the wordmark, the ethos and the holo edge', () => {
    expect(html).toContain('class="brand"');
    expect(html).toContain('maia-ui');
    expect(html).toContain('class="bk-ethos"');
    expect(html).toMatch(/class="divider bk-cover-edge"/);
  });
  test('every colour token has a swatch, a name and a copy button', () => {
    for (const g of kit.COLOUR_GROUPS) for (const t of g.tokens) {
      expect(html).toContain(kit.varChain(t.chain));
      expect(html).toContain(`aria-label="Copy var(${t.chain[0]})"`);
    }
  });
  test('the surface levels, the dock sample, the focus samples, every icon and the screen are there', () => {
    for (const s of kit.SURFACES) expect(html).toContain(s.label);
    expect(html).toContain('aria-label="A dock panel in the dock look"');
    expect(html).toContain('bk-ring-btn');
    expect(html).toContain('bk-ring-field');
    expect(html).toContain('bk-ring-row');
    for (const i of kit.iconExports(maia as unknown as Record<string, unknown>)) expect(html).toContain(`title="${i.id}"`);
    expect(html).toContain('class="glass-card bk-screen-bar"');
  });
  test('built from maia-ui parts: no raw buttons or inputs of its own', () => {
    const src = readFileSync(join(import.meta.dir, '../gallery/brand-kit.tsx'), 'utf8');
    expect(src).not.toMatch(/<(button|input|select|textarea)\b/);
  });
});

describe('the helpers', () => {
  test('var chains paint the first token that is set', () => {
    expect(kit.varChain(['--a'])).toBe('var(--a)');
    expect(kit.varChain(['--a', '--b', '--c'])).toBe('var(--a, var(--b, var(--c)))');
    expect(kit.varChain(['--a'], '#000')).toBe('var(--a, #000)');
  });
  test('pick finds the first set token and says when it fell back', () => {
    expect(kit.pick({ '--b': ' #123 ' }, ['--a', '--b'])).toEqual({ name: '--b', value: '#123', fallback: true });
    expect(kit.pick({ '--a': 'x', '--b': 'y' }, ['--a', '--b'])).toEqual({ name: '--a', value: 'x', fallback: false });
    expect(kit.pick({}, ['--a', '--b'])).toEqual({ name: '--a', value: '', fallback: false });
  });
  test('surfaces fall back to --panel-surface and --glass when the surface scale is missing', () => {
    const dock = kit.SURFACES.find((s) => s.id === 'panel')!;
    expect(dock.fill.chain).toEqual(['--surface-panel', '--panel-surface', '--glass']);
    expect(kit.pick({ '--glass': 'rgba(1,1,1,.5)' }, dock.fill.chain).name).toBe('--glass');
    for (const s of kit.SURFACES) expect(s.fill.chain.length).toBeGreaterThan(1);
  });
  test('readable values: calc folded to px, blanks a dash, long stacks trimmed', () => {
    expect(kit.readable('calc(14px * 1)')).toBe('14px');
    expect(kit.readable('calc(8px * 0.7)')).toBe('5.6px');
    expect(kit.readable('')).toBe('—');
    expect(kit.readable('a'.repeat(80), 10)).toHaveLength(10);
  });
  test('the ease curve parses and draws, and makes room for an overshoot', () => {
    expect(kit.parseBezier('cubic-bezier(0.22, 0.8, 0.24, 1)')).toEqual([0.22, 0.8, 0.24, 1]);
    expect(kit.parseBezier('ease-out')).toBeNull();
    const p = kit.easePath([0.22, 0.8, 0.24, 1]);
    expect(p.d).toBe('M0 100 C22 20 24 0 100 0');
    expect(kit.easePath([0.34, 1.4, 0.64, 1]).maxY).toBe(1.4);
  });
  test('the icon list is read from the exports, so a new icon shows up by itself', () => {
    const icons = kit.iconExports(maia as unknown as Record<string, unknown>);
    expect(icons.length).toBeGreaterThan(20);
    expect(icons.map((i) => i.id)).toContain('PlayIcon');
    expect(icons.find((i) => i.id === 'ArrowUpRightIcon')!.name).toBe('Arrow Up Right');
    expect(kit.iconExports({ FooIcon: () => null, BarIcon: 'x', Icon: () => null })).toEqual([{ id: 'FooIcon', name: 'Foo' }]);
  });
  test('every token the page shows is in the live set', () => {
    const names = new Set(kit.kitTokenNames());
    for (const g of kit.COLOUR_GROUPS) for (const t of g.tokens) for (const n of t.chain) expect(names.has(n), n).toBe(true);
    expect(names.has('--ease')).toBe(true);
  });
});

describe('the design rules hold on the page', () => {
  test('focus uses the shared ring and never a visible outline', () => {
    const drawing = [...css.matchAll(/([^{}]*:focus-visible[^{}]*)\{([^}]*)\}/g)].filter((m) => /(outline|box-shadow)\s*:/.test(m[2]!));
    expect(drawing.length).toBeGreaterThan(0);
    for (const m of drawing) {
      expect(m[2]).toContain('var(--focus-ring');
      expect(m[2]).not.toMatch(/outline:(?!\s*2px solid var\(--focus-ring-outline)/);
    }
  });
  test('no side-stripe borders, nothing white', () => {
    expect(css).not.toMatch(/border-(left|right|inline-start|inline-end)\s*:/);
    expect(css).not.toMatch(/#fff\b|#ffffff\b|\bwhite\b/i);
  });
  test('grids balance: they auto-fit or auto-fill instead of stacking one column', () => {
    for (const sel of ['.bk-two', '.bk-three', '.bk-colour-grid', '.bk-surface-row', '.bk-screen-cards', '.bk-icons', '.bk-swatches']) {
      const rule = new RegExp(`\\${sel} \\{[^}]*grid-template-columns: repeat\\(auto-(fit|fill)`);
      expect(css, sel).toMatch(rule);
    }
  });
});
