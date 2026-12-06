// maia-ui themes: per-machine theme preferences. A global theme, optional per-app and per-engine overrides, imported
// schemes and the wire prefs, serialised as versioned JSON. New in maia-ui, for merope's tokens @ snapshot/flow-engine
// (df1621e). Precedence, most specific first: engine, then app, then global, then the app's default. An override that
// names a theme no longer installed is skipped, never an error.

import { isHex } from './colour';
import { normaliseWirePrefs, defaultWirePrefs, type WirePrefs } from './wires';
import type { ThemeSpec } from './tokens';

export const THEME_PREFS_VERSION = 1;

export interface ThemePrefs {
  v: typeof THEME_PREFS_VERSION;
  /** Theme id, or '' for the app's default. */
  global: string;
  /** app id → theme id */
  apps: Record<string, string>;
  /** engine id (a synth page, a Playground module) → theme id */
  engines: Record<string, string>;
  /** Schemes the user imported (kept as specs; resolved on load). */
  custom: ThemeSpec[];
  wires: WirePrefs;
}

export const defaultThemePrefs = (): ThemePrefs =>
  ({ v: THEME_PREFS_VERSION, global: '', apps: {}, engines: {}, custom: [], wires: defaultWirePrefs() });

export interface ThemeScopeKey { app?: string; engine?: string }

/** Where a resolved theme came from, for the picker's "Using global (Nord)" line. */
export type ThemeSource = 'engine' | 'app' | 'global' | 'default';

export function resolveThemeId(prefs: ThemePrefs, scope: ThemeScopeKey, has: (id: string) => boolean, fallback: string): { id: string; source: ThemeSource } {
  const e = scope.engine ? prefs.engines[scope.engine] : undefined;
  if (e && has(e)) return { id: e, source: 'engine' };
  const a = scope.app ? prefs.apps[scope.app] : undefined;
  if (a && has(a)) return { id: a, source: 'app' };
  if (prefs.global && has(prefs.global)) return { id: prefs.global, source: 'global' };
  return { id: fallback, source: 'default' };
}

/** Set or clear (id '' or null) an override; returns new prefs. */
export function setThemeChoice(prefs: ThemePrefs, level: 'global' | { app: string } | { engine: string }, id: string | null): ThemePrefs {
  const next: ThemePrefs = { ...prefs, apps: { ...prefs.apps }, engines: { ...prefs.engines } };
  if (level === 'global') next.global = id ?? '';
  else if ('engine' in level) id ? (next.engines[level.engine] = id) : delete next.engines[level.engine];
  else id ? (next.apps[level.app] = id) : delete next.apps[level.app];
  return next;
}

const strMap = (v: unknown): Record<string, string> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => k && typeof x === 'string' && x));
};

const isSpec = (s: unknown): s is ThemeSpec => {
  const x = s as ThemeSpec;
  return !!x && typeof x.id === 'string' && typeof x.name === 'string' && (x.type === 'dark' || x.type === 'light')
    && !!x.palette && ['bg', 'fg', 'accent', 'red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink']
      .every((k) => isHex((x.palette as unknown as Record<string, unknown>)[k]));
};

/** Read prefs from JSON text or an object. Anything malformed falls back field by field; never throws. */
export function parseThemePrefs(input: unknown): ThemePrefs {
  let raw: unknown = input;
  if (typeof input === 'string') { try { raw = JSON.parse(input); } catch { raw = null; } }
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    v: THEME_PREFS_VERSION,
    global: typeof r.global === 'string' ? r.global : '',
    apps: strMap(r.apps),
    engines: strMap(r.engines),
    custom: Array.isArray(r.custom) ? r.custom.filter(isSpec) : [],
    wires: normaliseWirePrefs(r.wires),
  };
}

export const serializeThemePrefs = (p: ThemePrefs) => JSON.stringify(p);

export const THEME_PREFS_KEY = 'maia:theme';

/** Minimal Storage (localStorage, or a stub in tests). */
export interface PrefStorage { getItem(k: string): string | null; setItem(k: string, v: string): void }

/** A tiny store with subscribe, so a picker on one page re-themes an engine page that is open beside it. */
export function createThemeStore(storage: PrefStorage | null, key = THEME_PREFS_KEY) {
  let prefs = parseThemePrefs(storage?.getItem(key) ?? null);
  const subs = new Set<(p: ThemePrefs) => void>();
  return {
    get: () => prefs,
    set(next: ThemePrefs) {
      prefs = parseThemePrefs(next);
      try { storage?.setItem(key, serializeThemePrefs(prefs)); } catch { /* quota or private mode: keep in memory */ }
      subs.forEach((f) => f(prefs));
    },
    update(f: (p: ThemePrefs) => ThemePrefs) { this.set(f(prefs)); },
    subscribe(f: (p: ThemePrefs) => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
export type ThemeStore = ReturnType<typeof createThemeStore>;
