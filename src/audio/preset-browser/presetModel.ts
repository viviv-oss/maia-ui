// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// The preset list's logic, without any UI: which presets a search and filter show, stepping through them, and the words
// a screen reader hears. Shared by PresetBar and PresetBrowser, and usable by an app on its own (keys, tests).

/** Where a preset lives: built in (read-only), the person's own folder, or a synced folder. */
export type PresetSource = 'factory' | 'user' | 'cloud';

export interface PresetEntry {
  id: string;
  name: string;
  source: PresetSource;
  category?: string;
  tags?: readonly string[];
  notes?: string;
  /** A LineGlyph name for the category; a dot when missing. */
  glyph?: string;
  /** In the synced folder but not downloaded yet: shown dim, and loading it asks for the download. */
  away?: boolean;
}

/** The browser's filter: everything, favourites, or one source. */
export type PresetFilter = 'all' | 'fav' | PresetSource;

export const PRESET_SOURCE_NAMES: Record<PresetSource, string> = { factory: 'Factory', user: 'Yours', cloud: 'Cloud' };
export const PRESET_SOURCE_GLYPHS: Record<PresetSource, string> = { factory: 'pin', user: 'folder', cloud: 'cloud' };
export const PRESET_FILTERS: { value: PresetFilter; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'fav', label: 'Favourites' },
  { value: 'factory', label: 'Factory' }, { value: 'user', label: 'Yours' }, { value: 'cloud', label: 'Cloud' },
];

export interface PresetQuery {
  query?: string;
  filter?: PresetFilter;
  category?: string | null;
  favourites?: ReadonlySet<string>;
}

/** The presets a search, a filter and a category leave, in their order. The search matches name, category, tags and notes. */
export function filterPresets(list: readonly PresetEntry[], { query = '', filter = 'all', category = null, favourites }: PresetQuery): PresetEntry[] {
  const q = query.trim().toLowerCase();
  return list.filter((x) =>
    (filter === 'all' || (filter === 'fav' ? !!favourites?.has(x.id) : x.source === filter)) &&
    (!category || x.category === category) &&
    (!q || `${x.name} ${x.category ?? ''} ${(x.tags ?? []).join(' ')} ${x.notes ?? ''}`.toLowerCase().includes(q)));
}

/** The categories in a list, in first-seen order. */
export function presetCategories(list: readonly PresetEntry[]): string[] {
  return [...new Set(list.map((x) => x.category).filter((c): c is string => !!c))];
}

/** The preset `delta` places from `currentId`, wrapping round. When the current one isn't in the list, +1 gives the
 *  first and -1 the last. Undefined only for an empty list. */
export function stepPreset(list: readonly PresetEntry[], currentId: string | undefined, delta: number): PresetEntry | undefined {
  if (!list.length) return undefined;
  const i = list.findIndex((x) => x.id === currentId);
  if (i < 0) return delta >= 0 ? list[0] : list[list.length - 1];
  const n = list.length;
  return list[(((i + delta) % n) + n) % n];
}

/** What the preset button says to a screen reader: "Preset: Master Polish, edited". */
export function presetLabel(name: string | undefined, edited: boolean): string {
  return `Preset: ${name ?? 'None'}${edited ? ', edited' : ''}`;
}
