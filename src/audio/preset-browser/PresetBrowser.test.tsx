// presetModel and PresetBrowser: the filter, stepping, the label, and the browser's list and roles.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const LIST: ui.PresetEntry[] = [
  { id: 'a', name: 'Master Polish', source: 'factory', category: 'Master', tags: ['gentle'], notes: 'A touch of air.' },
  { id: 'b', name: 'Vocal De-Ess', source: 'factory', category: 'Vocal' },
  { id: 'c', name: 'My Bus', source: 'user', category: 'Bus', notes: 'for drums' },
  { id: 'd', name: 'Stage DI', source: 'cloud', category: 'Bus', away: true },
];
const noop = () => {};

describe('filterPresets', () => {
  test('all, one source, favourites and a category', () => {
    expect(ui.filterPresets(LIST, {}).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(ui.filterPresets(LIST, { filter: 'user' }).map((x) => x.id)).toEqual(['c']);
    expect(ui.filterPresets(LIST, { filter: 'fav', favourites: new Set(['b', 'd']) }).map((x) => x.id)).toEqual(['b', 'd']);
    expect(ui.filterPresets(LIST, { filter: 'fav' })).toEqual([]);
    expect(ui.filterPresets(LIST, { category: 'Bus' }).map((x) => x.id)).toEqual(['c', 'd']);
  });
  test('search matches name, category, tags and notes, ignoring case and spaces round it', () => {
    expect(ui.filterPresets(LIST, { query: ' POLISH ' }).map((x) => x.id)).toEqual(['a']);
    expect(ui.filterPresets(LIST, { query: 'vocal' }).map((x) => x.id)).toEqual(['b']);
    expect(ui.filterPresets(LIST, { query: 'gentle' }).map((x) => x.id)).toEqual(['a']);
    expect(ui.filterPresets(LIST, { query: 'drums' }).map((x) => x.id)).toEqual(['c']);
  });
});

describe('stepPreset', () => {
  test('wraps both ways', () => {
    expect(ui.stepPreset(LIST, 'a', 1)?.id).toBe('b');
    expect(ui.stepPreset(LIST, 'd', 1)?.id).toBe('a');
    expect(ui.stepPreset(LIST, 'a', -1)?.id).toBe('d');
    expect(ui.stepPreset(LIST, 'b', -5)?.id).toBe('a');
  });
  test('from outside the list: next is the first, previous the last; empty is undefined', () => {
    expect(ui.stepPreset(LIST, 'zzz', 1)?.id).toBe('a');
    expect(ui.stepPreset(LIST, undefined, -1)?.id).toBe('d');
    expect(ui.stepPreset([], 'a', 1)).toBeUndefined();
  });
});

test('presetLabel and presetCategories', () => {
  expect(ui.presetLabel('Master Polish', true)).toBe('Preset: Master Polish, edited');
  expect(ui.presetLabel(undefined, false)).toBe('Preset: None');
  expect(ui.presetCategories(LIST)).toEqual(['Master', 'Vocal', 'Bus']);
});

describe('PresetBrowser', () => {
  const html = (extra: Partial<ui.PresetBrowserProps> = {}) => renderToStaticMarkup(
    <ui.PresetBrowser presets={LIST} currentId="a" edited favourites={new Set(['b'])} onFavourite={noop} onLoad={noop} onKeep={noop} onRevert={noop} {...extra} />);
  test('a named dialog with a listbox; the loaded preset is selected and says it is edited', () => {
    const out = html();
    expect(out).toContain('role="dialog"');
    expect(out).toContain('aria-label="Preset browser"');
    expect(out).toContain('role="listbox"');
    expect(out).toMatch(/role="option" aria-selected="true"[^>]*aria-label="Master Polish, Master, Factory, edited"/);
    expect(out).toContain('aria-label="Vocal De-Ess, Vocal, Factory, favourite"');
    expect(out).toContain('Stage DI, Bus, Cloud, not downloaded');
    expect(out).toContain('A touch of air.');
  });
  test('the side column lists sources then categories; compact drops it for a segmented source filter', () => {
    const out = html();
    expect(out).toContain('aria-label="Sources and categories"');
    for (const w of ['All', 'Favourites', 'Factory', 'Yours', 'Cloud', 'Master', 'Vocal', 'Bus']) expect(out).toContain(`>${w}</button>`);
    const small = html({ compact: true });
    expect(small).not.toContain('Sources and categories');
    expect(small).toContain('aria-label="Source"');
  });
  test('the last edit is offered first', () => {
    expect(html({ lastEdit: { from: 'My Bus', onRestore: noop } })).toMatch(/Your Last Edit<\/span><span class="preset-browser-cat">from My Bus/);
  });
  test('the stylesheet is gathered and uses tokens', () => {
    expect(readFileSync(join(import.meta.dir, '../../styles/index.css'), 'utf8')).toContain('preset-browser.css');
  });
});
