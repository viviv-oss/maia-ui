// maia-ui tests for the Playground's library (gallery/library.ts): every gallery card has exactly one folder and none is
// missing, the tree and its search, where a row goes, old links finding their folder, and what it remembers.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as lib from '../gallery/library';
import { libHash, parseRoute } from '../gallery/routes';

const main = readFileSync(join(import.meta.dir, '../gallery/main.tsx'), 'utf8');
const block = main.slice(main.indexOf('const SECTIONS'), main.indexOf('] as const).map', main.indexOf('const SECTIONS')));
const ids = [...block.matchAll(/\['(\w+)', \w+\],/g)].map((m) => m[1]!);
const entries = lib.libEntries(ids);
const lib1 = (hash: string) => { const r = parseRoute(hash); if (r.page !== 'library') throw new Error(hash); return r; };

describe('folders', () => {
  test('every SECTIONS card has exactly one folder, and the map names no card that is not there', () => {
    expect(ids.length).toBeGreaterThan(60);
    expect(new Set(ids).size).toBe(ids.length);
    const folders = new Set(lib.FOLDERS.map((f) => f.id));
    for (const id of ids) {
      expect(lib.FOLDER_OF[id], id).toBeDefined();
      expect(folders.has(lib.FOLDER_OF[id]!), id).toBe(true);
    }
    expect(Object.keys(lib.FOLDER_OF).sort()).toEqual([...ids].sort());
  });
  test('every folder holds something, and folder ids are unique', () => {
    expect(new Set(lib.FOLDERS.map((f) => f.id)).size).toBe(lib.FOLDERS.length);
    for (const f of lib.FOLDERS) expect(entries.filter((e) => e.folder === f.id).length, f.id).toBeGreaterThan(0);
  });
});

describe('the tree', () => {
  test('Compose first, then every folder with its cards, each card once', () => {
    const tree = lib.libraryTree(entries);
    expect(tree[0]).toEqual({ id: lib.COMPOSE, label: 'Compose' });
    expect(tree.slice(1).map((n) => n.label)).toEqual(lib.FOLDERS.map((f) => f.label));
    const leaves = tree.flatMap((n) => n.children ?? []);
    expect(leaves.length).toBe(ids.length);
    expect(new Set(leaves.map((l) => l.id)).size).toBe(ids.length);
  });
  test('a search keeps matching cards, drops empty folders and opens the rest', () => {
    const tree = lib.libraryTree(entries, 'piano');
    expect(tree.map((n) => n.label)).toEqual(['Music']);
    expect(tree[0]!.children!.map((c) => c.label)).toEqual(['Piano roll']);
    expect(lib.matchedFolders(tree)).toEqual(['f:music']);
    expect(lib.libraryTree(entries, 'music').find((n) => n.id === 'f:music')!.children!.length).toBe(entries.filter((e) => e.folder === 'music').length);
    expect(lib.libraryTree(entries, 'compose')[0]!.id).toBe(lib.COMPOSE);
    expect(lib.libraryTree(entries, 'zzzz')).toEqual([]);
  });
  test('rows go to Compose, a folder or a component', () => {
    expect(lib.nodeHash(lib.COMPOSE, entries)).toBe('#playground');
    expect(lib.nodeHash('f:music', entries)).toBe('#lib/music');
    expect(lib.nodeHash('c:piano-roll', entries)).toBe('#lib/music/piano-roll');
    expect(lib.nodeHash('c:nope', entries)).toBe('#lib');
  });
});

describe('places', () => {
  test('an old #/<slug> link finds its folder', () => {
    const p = lib.resolvePlace(lib1('#/dial'), entries);
    expect(p.entry?.name).toBe('Dial');
    expect(lib.placeHash(p)).toBe('#lib/controls/dial');
    expect(lib.placeNode(p)).toBe('c:dial');
  });
  test('a component filed under the wrong folder still opens in its own', () => {
    expect(lib.placeHash(lib.resolvePlace(lib1('#lib/music/dial'), entries))).toBe('#lib/controls/dial');
  });
  test('a bare address is the home folder; unknown folders and components say so', () => {
    expect(lib.resolvePlace(lib1('#lib'), entries)).toEqual({ folder: lib.HOME_FOLDER, entry: null, missing: null });
    expect(lib.resolvePlace(lib1('#lib/nope'), entries)).toEqual({ folder: lib.HOME_FOLDER, entry: null, missing: 'nope' });
    expect(lib.resolvePlace(lib1('#lib/music/nope'), entries)).toEqual({ folder: 'music', entry: null, missing: 'nope' });
  });
  test('every card names a docs/<kebab>.md file', () => {
    expect(lib.docsFile(entries.find((e) => e.name === 'Bottom tab bar')!)).toBe('docs/bottom-tab-bar.md');
  });
});

describe('memory', () => {
  test('nothing kept, or something broken, starts with the home folder open', () => {
    expect(lib.readMemory(null)).toEqual(lib.LIB_START);
    expect(lib.readMemory('{not json')).toEqual(lib.LIB_START);
    expect(lib.readMemory('"str"')).toEqual(lib.LIB_START);
  });
  test('keeps the last route, open folders and the stage width, and throws out anything odd', () => {
    const m = lib.readMemory(JSON.stringify({ last: '#lib/music/piano-roll', open: ['f:music', 3, 'x;y'], width: 'tablet', free: 9999, device: true }));
    expect(m).toEqual({ last: '#lib/music/piano-roll', open: ['f:music'], width: 'tablet', free: 1600, device: true, full: false, sidebar: true, inspector: true, filter: 'all' });
    expect(lib.readMemory(JSON.stringify({ filter: 'graphs' })).filter).toBe('graphs');
    expect(lib.readMemory(JSON.stringify({ filter: 'nope' })).filter).toBe('all');
    expect(lib.filterEntries(lib.libEntries(['HoloScopeSection', 'OutputScopeSection', 'DialSection']), 'graphs').map((e) => e.id)).toEqual(['HoloScopeSection', 'OutputScopeSection']);
    expect(lib.filterEntries(lib.libEntries(['HoloScopeSection', 'OutputScopeSection']), 'ozo').map((e) => e.id)).toEqual(['HoloScopeSection']);
    expect(lib.readMemory(JSON.stringify({ last: 'javascript:alert(1)', width: 'huge' }))).toMatchObject({ last: null, width: 'fit' });
    expect(lib.readMemory(JSON.stringify({ last: '#playground' })).last).toBe('#playground');
  });
  test('keeps full screen, the sidebar and the inspector, and only as true or false', () => {
    expect(lib.readMemory(JSON.stringify({ full: true, sidebar: false, inspector: false }))).toMatchObject({ full: true, sidebar: false, inspector: false });
    expect(lib.readMemory(JSON.stringify({ full: 'yes', sidebar: 0, inspector: null }))).toMatchObject({ full: false, sidebar: true, inspector: true });
  });
});

describe('wide cards', () => {
  test('every wide card is a real card, and the scopes, charts, roll and tile layout are among them', () => {
    for (const id of lib.WIDE_CARDS) expect(ids, id).toContain(id);
    for (const id of ['OutputScopeSection', 'ClipViewSection', 'ResponseGraphSection', 'SignalSection', 'ChartsSection', 'PianoRollSection', 'TileLayoutSection']) expect(lib.WIDE_CARDS.has(id), id).toBe(true);
    expect(entries.find((e) => e.id === 'ChartsSection')!.wide).toBe(true);
    expect(entries.find((e) => e.id === 'DialSection')!.wide).toBe(false);
    for (const id of lib.FULL_CARDS) { expect(ids, id).toContain(id); expect(entries.find((e) => e.id === id)!.full, id).toBe(true); }
    expect(entries.find((e) => e.id === 'ThemesSection')!.full).toBe(true);
    expect(entries.find((e) => e.id === 'TokensSection')!.full).toBe(false);
  });
});

describe('the split Kit card', () => {
  const parts = lib.SPLIT_CARDS.kit!;
  test('is gone, and every piece it held is its own card with its own folder', () => {
    expect(ids).not.toContain('KitSection');
    expect(lib.FOLDER_OF.KitSection).toBeUndefined();
    for (const id of parts) { expect(ids, id).toContain(id); expect(lib.FOLDER_OF[id], id).toBeDefined(); }
    expect(lib.FOLDER_OF.HoldPadSection).toBe('music');
    expect(lib.FOLDER_OF.LevelMeterSection).toBe('media');
    expect(lib.FOLDER_OF.TiltCardSection).toBe('layout');
    expect(new Set(entries.map((e) => e.slug)).size).toBe(entries.length);
  });
  test('old links still open: #/kit the first piece, a folder the first piece in it, or the folder itself', () => {
    const first = entries.find((e) => e.id === parts[0])!;
    expect(lib.placeHash(lib.resolvePlace(lib1('#/kit'), entries))).toBe(libHash(first.folder, first.slug));
    expect(lib.placeHash(lib.resolvePlace(lib1('#lib/controls/kit'), entries))).toBe('#lib/controls/button-scale');
    expect(lib.resolvePlace(lib1('#lib/media/kit'), entries).entry?.id).toBe('LevelMeterSection');
    expect(lib.resolvePlace(lib1('#lib/overlays/kit'), entries)).toEqual({ folder: 'overlays', entry: null, missing: null });
    expect(lib.resolvePlace(lib1('#lib/nope/kit'), entries).entry).toBe(first);
  });
});

describe('stepping through the tree', () => {
  const order = lib.treeOrder(entries);
  const at = (slug: string) => lib.resolvePlace(lib1(`#/${slug}`), entries);
  test('the tree order is folder by folder and holds every card once', () => {
    expect(order.length).toBe(entries.length);
    expect(order.map((e) => e.folder)).toEqual(lib.FOLDERS.flatMap((f) => entries.filter((e) => e.folder === f.id).map(() => f.id)));
  });
  test('next and previous follow the tree, across folders, and wrap at the ends', () => {
    const i = order.findIndex((e) => e.slug === 'dial');
    expect(lib.stepEntry(entries, at('dial'), 1)).toBe(order[i + 1]!);
    expect(lib.stepEntry(entries, at('dial'), -1)).toBe(order[i - 1]!);
    const lastFoundation = order.filter((e) => e.folder === 'foundations').at(-1)!;
    expect(lib.stepEntry(entries, at(lastFoundation.slug), 1)!.folder).toBe('controls');
    expect(lib.stepEntry(entries, at(order[0]!.slug), -1)).toBe(order.at(-1)!);
    expect(lib.stepEntry(entries, at(order.at(-1)!.slug), 1)).toBe(order[0]!);
  });
  test('from a folder page next is its first card and previous the one before it; from Compose the ends', () => {
    const music = lib.resolvePlace(lib1('#lib/music'), entries);
    const first = order.findIndex((e) => e.folder === 'music');
    expect(lib.stepEntry(entries, music, 1)).toBe(order[first]!);
    expect(lib.stepEntry(entries, music, -1)).toBe(order[first - 1]!);
    expect(lib.stepEntry(entries, null, 1)).toBe(order[0]!);
    expect(lib.stepEntry(entries, null, -1)).toBe(order.at(-1)!);
    expect(lib.stepEntry([], null, 1)).toBeNull();
  });
});
