// maia-ui tests for the gallery's routes: the whole page, one section, the Playground, section names and search.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { matches, parseRoute, sectionName, slugOf } from '../gallery/routes';

describe('routes', () => {
  test('the hash picks the page', () => {
    expect(parseRoute('')).toEqual({ page: 'gallery', section: null });
    expect(parseRoute('#/dial')).toEqual({ page: 'gallery', section: 'dial' });
    expect(parseRoute('#/bottom-tab-bar/')).toEqual({ page: 'gallery', section: 'bottom-tab-bar' });
    expect(parseRoute('#nonsense')).toEqual({ page: 'gallery', section: null });
    expect(parseRoute('#playground')).toEqual({ page: 'playground', data: null });
    expect(parseRoute('#playground/abc_-1')).toEqual({ page: 'playground', data: 'abc_-1' });
  });
  test('names and slugs', () => {
    expect(sectionName('BottomTabBarSection')).toBe('Bottom tab bar');
    expect(sectionName('PadCard')).toBe('Pad');
    expect(sectionName('QrSection')).toBe('Qr');
    expect(slugOf('Bottom tab bar')).toBe('bottom-tab-bar');
  });
  test('search wants every word, any order and case', () => {
    expect(matches('Bottom tab bar', 'tab BOT')).toBe(true);
    expect(matches('Bottom tab bar', 'tab sheet')).toBe(false);
    expect(matches('Dial', '')).toBe(true);
  });
  test('every gallery section gets its own route, none twice', () => {
    const main = readFileSync(join(import.meta.dir, '../gallery/main.tsx'), 'utf8');
    const ids = [...main.matchAll(/\['(\w+)', \w+\],/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(60);
    const slugs = ids.map((id) => slugOf(sectionName(id)));
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
