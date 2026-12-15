// maia-ui tests for the workbench's routes: the library (a folder, one component, old #/<slug> links), the Playground's
// Compose, section names and search.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { libHash, matches, parseRoute, sectionName, slugOf } from '../gallery/routes';

describe('routes', () => {
  test('the hash picks the page', () => {
    expect(parseRoute('')).toEqual({ page: 'library', folder: null, slug: null });
    expect(parseRoute('#')).toEqual({ page: 'library', folder: null, slug: null });
    expect(parseRoute('#nonsense')).toEqual({ page: 'library', folder: null, slug: null });
    expect(parseRoute('#playground')).toEqual({ page: 'playground', data: null });
    expect(parseRoute('#playground/abc_-1')).toEqual({ page: 'playground', data: 'abc_-1' });
  });
  test('old gallery links (#/<slug>) open that component in the library', () => {
    expect(parseRoute('#/dial')).toEqual({ page: 'library', folder: null, slug: 'dial' });
    expect(parseRoute('#/bottom-tab-bar/')).toEqual({ page: 'library', folder: null, slug: 'bottom-tab-bar' });
  });
  test('library routes: the root, a folder, one component', () => {
    expect(parseRoute('#lib')).toEqual({ page: 'library', folder: null, slug: null });
    expect(parseRoute('#lib/')).toEqual({ page: 'library', folder: null, slug: null });
    expect(parseRoute('#lib/controls')).toEqual({ page: 'library', folder: 'controls', slug: null });
    expect(parseRoute('#lib/controls/')).toEqual({ page: 'library', folder: 'controls', slug: null });
    expect(parseRoute('#lib/controls/dial')).toEqual({ page: 'library', folder: 'controls', slug: 'dial' });
    expect(parseRoute('#lib/con trols/dial')).toEqual({ page: 'library', folder: null, slug: null });
    expect(parseRoute('#lib/controls/<x>')).toEqual({ page: 'library', folder: 'controls', slug: null });
    expect(parseRoute('#library')).toEqual({ page: 'library', folder: null, slug: null });
  });
  test('libHash builds what parseRoute reads', () => {
    expect(libHash('music')).toBe('#lib/music');
    expect(libHash('music', 'piano-roll')).toBe('#lib/music/piano-roll');
    expect(libHash('music', null)).toBe('#lib/music');
    expect(parseRoute(libHash('music', 'piano-roll'))).toEqual({ page: 'library', folder: 'music', slug: 'piano-roll' });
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
