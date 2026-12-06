// maia-ui Experimental: one per-machine switch that turns on experimental pieces (wilder visuals, feeds, tools) wherever
// an app gates them, plus a list of what is new behind it so a gentle cue can point at each until it has been opened.
// New in maia-ui. Docs: docs/experimental.md.
//
// Off (the default) means nothing changes. The switch and the seen list persist in localStorage under
// maia:experimental; other tabs follow through the storage event. The resolved state is written on <html>:
//   data-experimental="on" | "off"
//   data-experimental-new="yes" | "no"     (an item registered by the app has not been opened yet)
// The items themselves come from the app (registerExperimental), usually read from a JSON list in its repo.

export const EXPERIMENTAL_VERSION = 1;
export const EXPERIMENTAL_KEY = 'maia:experimental';

/** One experimental piece. `seen: true` in the app's own list counts as seen everywhere. */
export interface ExperimentalItem {
  id: string;
  name: string;
  /** Where it appears, in plain words (a page, a panel). */
  where: string;
  /** One line on what it is. */
  note?: string;
  /** ISO date or date-time it landed. */
  added_at: string;
  seen?: boolean;
}

export interface ExperimentalPrefs { v: typeof EXPERIMENTAL_VERSION; on: boolean; seen: string[] }

export interface ExperimentalState {
  on: boolean;
  items: ExperimentalItem[];
  seen: string[];
  /** Items not yet opened, newest first. */
  unseen: ExperimentalItem[];
}

export const defaultExperimental = (): ExperimentalPrefs => ({ v: EXPERIMENTAL_VERSION, on: false, seen: [] });

/** Read prefs from JSON text or an object; anything malformed falls back to the defaults. Never throws. */
export function parseExperimental(input: unknown): ExperimentalPrefs {
  let raw: unknown = input;
  if (typeof input === 'string') { try { raw = JSON.parse(input); } catch { raw = null; } }
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const seen = Array.isArray(r.seen) ? [...new Set(r.seen.filter((s): s is string => typeof s === 'string'))] : [];
  return { v: EXPERIMENTAL_VERSION, on: r.on === true, seen };
}

const validItem = (i: unknown): i is ExperimentalItem => {
  const o = i as Record<string, unknown> | null;
  return !!o && typeof o.id === 'string' && o.id !== '' && typeof o.name === 'string' && typeof o.where === 'string' && typeof o.added_at === 'string';
};

/** Merge items by id (later ones replace earlier ones). Malformed items are dropped. */
export function mergeExperimentalItems(a: readonly ExperimentalItem[], b: readonly unknown[]): ExperimentalItem[] {
  const map = new Map<string, ExperimentalItem>();
  for (const i of a) map.set(i.id, i);
  for (const i of b) if (validItem(i)) map.set(i.id, { ...map.get(i.id), ...i });
  return [...map.values()];
}

/** The state from prefs and the registered items. */
export function resolveExperimental(p: ExperimentalPrefs, items: readonly ExperimentalItem[]): ExperimentalState {
  const seenSet = new Set(p.seen);
  for (const i of items) if (i.seen) seenSet.add(i.id);
  const seen = [...seenSet];
  const unseen = items.filter((i) => !seenSet.has(i.id)).sort((x, y) => (x.added_at < y.added_at ? 1 : x.added_at > y.added_at ? -1 : 0));
  return { on: p.on, items: [...items], seen, unseen };
}

export function experimentalAttributes(s: ExperimentalState): Record<string, string> {
  return { 'data-experimental': s.on ? 'on' : 'off', 'data-experimental-new': s.unseen.length ? 'yes' : 'no' };
}

interface ExperimentalStorage { getItem(k: string): string | null; setItem(k: string, v: string): void }

/** A store: state, set, register, markSeen, subscribe. Persists the switch and the seen list. */
export function createExperimentalStore(storage: ExperimentalStorage | null, key = EXPERIMENTAL_KEY) {
  let prefs = parseExperimental(storage?.getItem(key) ?? null);
  let items: ExperimentalItem[] = [];
  let state = resolveExperimental(prefs, items);
  const subs = new Set<(s: ExperimentalState) => void>();
  const emit = () => { state = resolveExperimental(prefs, items); subs.forEach((f) => f(state)); };
  const save = () => { try { storage?.setItem(key, JSON.stringify(prefs)); } catch { /* quota or private mode */ } };
  return {
    key,
    state: () => state,
    prefs: () => prefs,
    set(on: boolean) { if (prefs.on === on) return; prefs = { ...prefs, on }; save(); emit(); },
    register(next: readonly unknown[]) { items = mergeExperimentalItems(items, next); emit(); },
    markSeen(id: string) { if (prefs.seen.includes(id)) return; prefs = { ...prefs, seen: [...prefs.seen, id] }; save(); emit(); },
    reload() { prefs = parseExperimental(storage?.getItem(key) ?? null); emit(); },
    subscribe(f: (s: ExperimentalState) => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
export type ExperimentalStore = ReturnType<typeof createExperimentalStore>;

/* The page's one store, applied to <html> -------------------------------- */

const safeStorage = (): ExperimentalStorage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

export const experimental: ExperimentalStore = createExperimentalStore(safeStorage());
let installed = false;

function apply(s: ExperimentalState) {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  for (const [k, v] of Object.entries(experimentalAttributes(s))) if (el.getAttribute(k) !== v) el.setAttribute(k, v);
}

function install() {
  if (installed) return;
  installed = true;
  experimental.subscribe(apply);
  if (typeof addEventListener === 'function') addEventListener('storage', (e: StorageEvent) => { if (e.key === experimental.key) experimental.reload(); });
  apply(experimental.state());
}

/** The state now. */
export function experimentalState(): ExperimentalState { install(); return experimental.state(); }
/** True when the Experimental switch is on. */
export const experimentalOn = () => experimentalState().on;
export function setExperimental(on: boolean): void { install(); experimental.set(on); }
export function toggleExperimental(): boolean { const next = !experimentalOn(); setExperimental(next); return next; }
/** Called on every change (this page, another tab, a new item). Returns unsubscribe. */
export function subscribeExperimental(f: (s: ExperimentalState) => void): () => void { install(); return experimental.subscribe(f); }
/** Add or update the app's experimental items (merged by id). */
export function registerExperimental(items: readonly unknown[]): void { install(); experimental.register(items); }
/** The piece was opened: its cue clears. */
export function markExperimentalSeen(id: string): void { install(); experimental.markSeen(id); }
