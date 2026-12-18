// The Playground's library (15 Dec 2026): every gallery card sorted into one folder, as a component library's sidebar
// (Storybook's) sorts its stories. The folders and which card goes where are here; main.tsx keeps the cards (SECTIONS),
// playground.tsx draws the tree (maia-ui's TreeNav) and the pages. Pure, so a test can check every card has exactly
// one folder.
import type { TreeNode } from '../src/components/TreeNav';
import { libHash, matches, sectionName, slugOf, type Route } from './routes';

export interface Folder { id: string; label: string; blurb: string }

export const FOLDERS = [
  { id: 'brand-kit', label: 'Brand kit', blurb: 'The design language on one page: colour, type, surfaces, shape, motion, focus, icons, and a screen in use.' },
  { id: 'foundations', label: 'Foundations', blurb: 'Tokens, themes, icons, comfort and what the device can do.' },
  { id: 'controls', label: 'Controls', blurb: 'Buttons, dials, sliders, pads and pickers.' },
  { id: 'forms', label: 'Forms and fields', blurb: 'Fields, rows, dates and times, and the settings sheet.' },
  { id: 'overlays', label: 'Overlays and menus', blurb: 'Palettes, menus, popovers, confirms, tours and sheets.' },
  { id: 'panels', label: 'Panels and docking', blurb: 'Docks, floating and side panels, splits, rails and grips.' },
  { id: 'layout', label: 'Layout and scrolling', blurb: 'Strips that scroll, dividers, fitted text and page chrome.' },
  { id: 'media', label: 'Media and audio', blurb: 'Pictures, captions, drops, levels, transports and inputs.' },
  { id: 'music', label: 'Music', blurb: 'Steps, trackers, rolls, keys, pads, loops and sessions.' },
  { id: 'feedback', label: 'Feedback and status', blurb: 'Status, loading, sync, crash cards and on-air lights.' },
  { id: 'navigation', label: 'Navigation', blurb: 'Tab bars, rails, indexes, link tiles and share codes.' },
  { id: 'data', label: 'Data and charts', blurb: 'Charts, summary cards and logs.' },
  { id: 'ozo', label: 'ozo ports', blurb: 'Music pieces brought over from ozo as they are (waves, spectra, instrument views), to be made universal later.' },
  { id: 'experimental', label: 'Experimental', blurb: 'The experimental gate and the Remix sandbox.' },
] as const satisfies readonly Folder[];

export type FolderId = (typeof FOLDERS)[number]['id'];

/** Which folder each gallery card (by its component's name in main.tsx's SECTIONS) belongs to. */
export const FOLDER_OF: Record<string, FolderId> = {
  BrandKitSection: 'brand-kit',

  TokensSection: 'foundations', ThemesSection: 'foundations', EffectsSection: 'foundations', IconsSection: 'foundations', GlyphSection: 'foundations',
  ComfortSection: 'foundations', PanelOpacitySection: 'foundations', CapabilitySection: 'foundations', HoloFoilSection: 'foundations',

  ButtonsSection: 'controls', ButtonScaleSection: 'controls', ParamSection: 'controls', DialSection: 'controls', InlineNumberSection: 'controls', ParamMenuSection: 'controls', SliderSection: 'controls',
  StepSliderSection: 'controls', DragLockSection: 'controls', PadCard: 'controls', TileGridSection: 'controls', ChoiceSection: 'controls', BarDrawSection: 'controls',

  PreferencesSection: 'forms', FormsSection: 'forms', FormRowSection: 'forms', CodeFieldSection: 'forms', TimeFieldSection: 'forms', CalendarSection: 'forms',

  CommandSection: 'overlays', PopoverSection: 'overlays', ChangeConfirmSection: 'overlays', TourSection: 'overlays',
  BottomSheetSection: 'overlays', FindBarSection: 'overlays', PickerButtonSection: 'overlays',

  DockSection: 'panels', PanelLayerSection: 'panels', SidePanelSection: 'panels', BottomPanelSection: 'panels',
  MacColumnSection: 'panels',
  SplitPaneSection: 'panels', PaneToolsSection: 'panels', TileLayoutSection: 'panels', RailSection: 'panels',
  ResizeGripSection: 'panels', WorkbenchSection: 'panels',

  HScrollSection: 'layout', WindowGripSection: 'layout', DividerSection: 'layout', FitTextSection: 'layout', ExpandableSection: 'layout',
  IslandSection: 'layout', SiteFooterSection: 'layout', TiltCardSection: 'layout', ScrollAreaSection: 'layout',

  MediaSection: 'media', CaptionSection: 'media', AudioDropSection: 'media', PlayOrbSection: 'media', LiveInputSection: 'media',
  SignalSection: 'media', CaptureSection: 'media', SoundLocatorSection: 'media', TransportSection: 'media',
  MiniTransportSection: 'media', TransportButtonSection: 'media', PresetBarSection: 'media', PresetBrowserSection: 'media', AbSlotsSection: 'media', BypassButtonSection: 'media', LevelMeterSection: 'media', SpectrumBarsSection: 'media',
  OutputScopeSection: 'media', ClipViewSection: 'media', ResponseGraphSection: 'media', ResponseGraphRegionsSection: 'media',

  StepPadsSection: 'music', TrackerSection: 'music', RoutingSection: 'music', DecayViewSection: 'music', PianoRollSection: 'music', ScaleKeysSection: 'music',
  PadsSection: 'music', ChordReadoutSection: 'music', LoopRingSection: 'music', ModSection: 'music', SessionSection: 'music',
  BeatPhaseSection: 'music', MidiStatusSection: 'music', SpaceSection: 'music', HoldPadSection: 'music',
  OrbitViewSection: 'music', OrbitFieldSection: 'music',

  StatusSection: 'feedback', SkeletonSection: 'feedback', SyncStatusSection: 'feedback', ErrorBoundarySection: 'feedback',
  StationSection: 'feedback', StatusOverlaysSection: 'feedback',

  BottomTabBarSection: 'navigation', ContextRailSection: 'navigation', ScrubIndexSection: 'navigation',
  LinkTileSection: 'navigation', QrSection: 'navigation', ShareLinkSection: 'navigation',

  ChartsSection: 'data', SharedPiecesSection: 'data', OutputSection: 'data', DiffViewSection: 'data',

  HoloScopeSection: 'ozo', WavetableViewSection: 'ozo', HarmonicsEditorSection: 'ozo', GrainScopeSection: 'ozo', SampleWaveSection: 'ozo', DrumVisualsSection: 'ozo', TransferCurveSection: 'ozo', ChainSlotSection: 'ozo', ChainStripSection: 'ozo', LoudnessReadoutSection: 'ozo', HuePickerSection: 'ozo', GainHistorySection: 'ozo', DynamicsCurveSection: 'ozo', SupplySection: 'ozo',

  ExperimentalSection: 'experimental', SandboxSection: 'experimental',
};

/** The sidebar's filter (15 Dec 2026): show every card, or only one kind across folders. A card may be in several. */
export const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'graphs', label: 'Waves and spectra' },
  { id: 'ozo', label: 'ozo ports' },
] as const;
export type FilterId = (typeof FILTERS)[number]['id'];
const GRAPH_CARDS: ReadonlySet<string> = new Set([
  'OutputScopeSection', 'ClipViewSection', 'ResponseGraphSection', 'ResponseGraphRegionsSection', 'TransferCurveSection', 'ChainSlotSection', 'ChainStripSection', 'LoudnessReadoutSection', 'HuePickerSection', 'GainHistorySection', 'DynamicsCurveSection', 'SupplySection', 'SpectrumBarsSection', 'LevelMeterSection', 'SignalSection',
  'BarDrawSection', 'HoloScopeSection', 'WavetableViewSection', 'HarmonicsEditorSection', 'GrainScopeSection', 'SampleWaveSection', 'DrumVisualsSection',
]);
/** The cards a filter keeps. */
export function filterEntries<E extends { id: string; folder: string }>(entries: readonly E[], filter: FilterId): E[] {
  if (filter === 'graphs') return entries.filter((e) => GRAPH_CARDS.has(e.id));
  if (filter === 'ozo') return entries.filter((e) => e.folder === 'ozo');
  return [...entries];
}

/** The folder of the first page when nothing else is asked for or remembered. */
export const HOME_FOLDER: FolderId = 'foundations';

export const folderById = (id: string | null | undefined): Folder | undefined => FOLDERS.find((f) => f.id === id);

/** Cards that are naturally wide (scopes, clip view, response graph, charts, rolls, trackers, tile layouts, panels):
 *  in a folder's grid they take two columns (or the whole row when there are fewer), so they never get squeezed. */
export const WIDE_CARDS: ReadonlySet<string> = new Set([
  'BrandKitSection',
  'TokensSection', 'StepPadsSection', 'TrackerSection', 'RoutingSection', 'DecayViewSection', 'PianoRollSection', 'SignalSection',
  'OutputSection', 'ChartsSection', 'TileLayoutSection', 'WorkbenchSection', 'SplitPaneSection', 'DockSection',
  'PanelLayerSection', 'SidePanelSection', 'BottomPanelSection', 'MacColumnSection', 'SessionSection', 'SandboxSection',
  'OutputScopeSection', 'ClipViewSection', 'ResponseGraphSection', 'ResponseGraphRegionsSection', 'HoloScopeSection', 'GrainScopeSection', 'SampleWaveSection', 'DrumVisualsSection', 'OrbitFieldSection', 'DiffViewSection', 'EffectsSection',
  'FormsSection', 'SharedPiecesSection', 'QrSection',
]);

/** Cards that were split up, by their old slug, with the cards they became (in their old order). Old links to them
 *  (#/kit, #lib/controls/kit) still open: the first of those cards in the folder the link names, or the folder itself
 *  when it holds none of them, or the first of them when the link names no folder. */
export const SPLIT_CARDS: Readonly<Record<string, readonly string[]>> = {
  kit: [
    'HoldPadSection', 'TiltCardSection', 'LevelMeterSection', 'SpectrumBarsSection', 'OutputScopeSection', 'ClipViewSection',
    'ResponseGraphSection', 'OrbitViewSection', 'OrbitFieldSection', 'DiffViewSection', 'ScrollAreaSection', 'EffectsSection',
    'ButtonScaleSection', 'FormsSection', 'ParamSection', 'StatusOverlaysSection', 'ShareLinkSection',
  ],
};

/** Cards that take the whole row of a folder's grid: rich enough that their own demos sit in a grid of their own, side
 *  by side, instead of one long stack (Themes ran 2,100 px tall across two columns). */
export const FULL_CARDS: ReadonlySet<string> = new Set(['ThemesSection']);

/** One card in the library. */
export interface LibEntry { id: string; name: string; slug: string; folder: FolderId; wide: boolean; full: boolean }

/** Names, slugs and folders for the cards, in SECTIONS order (a card with no folder lands in Experimental). */
export function libEntries(ids: readonly string[]): LibEntry[] {
  return ids.map((id) => { const name = sectionName(id); return { id, name, slug: slugOf(name), folder: FOLDER_OF[id] ?? 'experimental', wide: WIDE_CARDS.has(id) || FULL_CARDS.has(id), full: FULL_CARDS.has(id) }; });
}

/** The cards in the tree's order: folder by folder, each folder's cards in SECTIONS order. */
export const treeOrder = (entries: readonly LibEntry[]): LibEntry[] => FOLDERS.flatMap((f) => entries.filter((e) => e.folder === f.id));

/** The component before (by -1) or after (by 1) a place, across the whole tree, wrapping at the ends. From a folder's
 *  page, next is its first card and previous the card just before the folder; from Compose (null), the first or last. */
export function stepEntry(entries: readonly LibEntry[], place: LibPlace | null, by: -1 | 1): LibEntry | null {
  const order = treeOrder(entries);
  if (!order.length) return null;
  const at = (i: number) => order[((i % order.length) + order.length) % order.length]!;
  if (!place) return by > 0 ? order[0]! : order[order.length - 1]!;
  if (place.entry) {
    const i = order.findIndex((e) => e.id === place.entry!.id);
    if (i >= 0) return at(i + by);
  }
  const first = order.findIndex((e) => e.folder === place.folder);
  if (first < 0) return by > 0 ? order[0]! : order[order.length - 1]!;
  return by > 0 ? order[first]! : at(first - 1);
}

/** The tree's ids: Compose, a folder, a component. */
export const COMPOSE = 'compose';
export const folderNode = (folder: string) => `f:${folder}`;
export const itemNode = (slug: string) => `c:${slug}`;

/** The sidebar: Compose first, then each folder with its cards. A query keeps the cards whose name (or folder) matches
 *  and drops empty folders; Compose stays while the query fits it. */
export function libraryTree(entries: readonly LibEntry[], query = ''): TreeNode[] {
  const q = query.trim();
  const out: TreeNode[] = [];
  if (!q || matches('Compose panel builder playground', q)) out.push({ id: COMPOSE, label: 'Compose' });
  for (const f of FOLDERS) {
    const all = entries.filter((e) => e.folder === f.id);
    const shown = q ? all.filter((e) => matches(e.name, q) || matches(`${f.label} ${e.name}`, q)) : all;
    if (!shown.length) continue;
    out.push({ id: folderNode(f.id), label: f.label, meta: shown.length, children: shown.map((e) => ({ id: itemNode(e.slug), label: e.name })) });
  }
  return out;
}

/** The folder ids a query should show open (every folder that has a match). */
export const matchedFolders = (tree: readonly TreeNode[]) => tree.filter((n) => n.children).map((n) => n.id);

/** Where a tree row goes. */
export function nodeHash(id: string, entries: readonly LibEntry[]): string {
  if (id === COMPOSE) return '#playground';
  if (id.startsWith('f:')) return libHash(id.slice(2));
  const e = entries.find((x) => itemNode(x.slug) === id);
  return e ? libHash(e.folder, e.slug) : '#lib';
}

/** A library route made whole: the component's real folder (old #/<slug> links have none), the home folder when the
 *  route names nothing, and nothing for a component or folder that does not exist. */
export type LibPlace = { folder: FolderId; entry: LibEntry | null; missing: string | null };

export function resolvePlace(route: Extract<Route, { page: 'library' }>, entries: readonly LibEntry[]): LibPlace {
  if (route.slug) {
    const e = entries.find((x) => x.slug === route.slug);
    if (e) return { folder: e.folder, entry: e, missing: null };
    const f = folderById(route.folder);
    const parts = (SPLIT_CARDS[route.slug] ?? []).map((id) => entries.find((x) => x.id === id)).filter((x): x is LibEntry => !!x);
    if (parts.length) {
      const inFolder = f ? parts.find((x) => x.folder === f.id) : undefined;
      if (inFolder) return { folder: inFolder.folder, entry: inFolder, missing: null };
      if (f) return { folder: f.id as FolderId, entry: null, missing: null };
      return { folder: parts[0]!.folder, entry: parts[0]!, missing: null };
    }
    return { folder: (f?.id as FolderId | undefined) ?? HOME_FOLDER, entry: null, missing: route.slug };
  }
  const f = folderById(route.folder);
  if (f) return { folder: f.id as FolderId, entry: null, missing: null };
  return { folder: HOME_FOLDER, entry: null, missing: route.folder };
}

/** The canonical address of a place, and its tree row. */
export const placeHash = (p: LibPlace) => libHash(p.folder, p.entry?.slug);
export const placeNode = (p: LibPlace) => (p.entry ? itemNode(p.entry.slug) : folderNode(p.folder));

/** The docs file a component's page names: docs/<kebab>.md. */
export const docsFile = (e: LibEntry) => `docs/${e.slug}.md`;

// ---------- what the library remembers (localStorage) ----------

export const LIB_STORE = 'maia.library.v1';
export type LibWidth = 'fit' | 'phone' | 'tablet' | 'desktop' | 'free';
export const LIB_WIDTHS: readonly LibWidth[] = ['fit', 'phone', 'tablet', 'desktop', 'free'];

/** The last route opened (a #lib address or #playground), the open folders, the library's own stage width (it fits
 *  the stage by default; Compose keeps its own), and the view the shortcuts set: full screen, the sidebar, the
 *  inspector. */
export interface LibMemory {
  last: string | null; open: string[]; width: LibWidth; free: number; device: boolean;
  full: boolean; sidebar: boolean; inspector: boolean; filter: FilterId;
}
export const LIB_START: LibMemory = {
  last: null, open: [folderNode(HOME_FOLDER)], width: 'fit', free: 720, device: false, full: false, sidebar: true, inspector: true, filter: 'all',
};

/** Read what was kept, safely: anything odd falls back to the start. */
export function readMemory(raw: string | null): LibMemory {
  let m: unknown = null;
  try { m = raw ? JSON.parse(raw) : null; } catch { /* broken: start over */ }
  if (!m || typeof m !== 'object') return { ...LIB_START, open: [...LIB_START.open] };
  const o = m as Record<string, unknown>;
  const last = typeof o.last === 'string' && /^#(lib(\/[\w-]+){0,2}|playground)$/.test(o.last) ? o.last : null;
  const open = Array.isArray(o.open) ? o.open.filter((x): x is string => typeof x === 'string' && /^f:[\w-]+$/.test(x)) : [...LIB_START.open];
  const width = LIB_WIDTHS.find((w) => w === o.width) ?? LIB_START.width;
  const free = typeof o.free === 'number' && Number.isFinite(o.free) ? Math.min(1600, Math.max(280, Math.round(o.free))) : LIB_START.free;
  const flag = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  return {
    last, open, width, free, device: o.device === true,
    full: flag(o.full, LIB_START.full), sidebar: flag(o.sidebar, LIB_START.sidebar), inspector: flag(o.inspector, LIB_START.inspector),
    filter: FILTERS.find((f) => f.id === o.filter)?.id ?? LIB_START.filter,
  };
}
