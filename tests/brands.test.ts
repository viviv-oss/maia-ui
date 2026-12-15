// maia-ui tests for the brand token sets: four brands, generic is empty, overrides, and the CSS they paste as.
import { describe, expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as ui from '../src/index';

const css = readdirSync(join(import.meta.dir, '../src/styles')).map((f) => readFileSync(join(import.meta.dir, '../src/styles', f), 'utf8')).join('\n');

describe('brands', () => {
  test('generic, holo, ozo and viviv; generic sets nothing', () => {
    expect(ui.BRANDS.map((b) => b.id)).toEqual(['generic', 'holo', 'ozo', 'viviv']);
    expect(Object.keys(ui.brandById('generic').tokens)).toHaveLength(0);
    expect(ui.brandById('nope').id).toBe('generic');
  });
  test('every token a brand sets is one maia-ui reads (a brand is tokens, never a fork)', () => {
    for (const b of ui.BRANDS) for (const k of Object.keys(b.tokens)) {
      expect(k.startsWith('--')).toBe(true);
      expect(css.includes(`var(${k}`) || css.includes(`${k}:`)).toBe(true);
    }
  });
  test('overrides go over a brand; an empty one drops it', () => {
    const t = ui.brandTokens('viviv', { '--accent': '#ff0000', '--radius-scale': '', '--new': '1' });
    expect(t['--accent']).toBe('#ff0000');
    expect(t['--radius-scale']).toBeUndefined();
    expect(t['--new']).toBe('1');
    expect(ui.brandById('viviv').tokens['--accent']).toBe('#7cf3ff'); // the set itself is untouched
  });
  test('brandCss pastes as a rule', () => {
    expect(ui.brandCss({ '--accent': '#fff' }, '.panel')).toBe('.panel {\n  --accent: #fff;\n}');
    expect(ui.brandCss({})).toBe(':root {}');
    expect(ui.brandStyle({ '--accent': '#fff' })).toEqual({ '--accent': '#fff' } as never);
  });
});
