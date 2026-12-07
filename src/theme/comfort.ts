// maia-ui comfort, new in maia-ui over merope tokens @ snapshot/flow-engine (df1621e): per-machine comfort settings
// (Reduce motion, Reduce transparency, No flashing, Higher contrast, Calm visuals, Quiet UI sounds) and Performance mode.
//
// The resolved settings are written as data attributes on <html>, so every component, stylesheet and canvas can check
// them alongside the OS media queries:
//   data-motion="reduce" | "full"            (already folds in prefers-reduced-motion when set to follow the system)
//   data-transparency="reduce" | "full"      (folds in prefers-reduced-transparency)
//   data-contrast="more" | "normal"          (folds in prefers-contrast: more)
//   data-flashing="off" | "on"               ("off": no strobes, flashes or fast brightness swings)
//   data-calm="on" | "off"                   ("on": decorative backgrounds, shaders and swarms pause)
//   data-ui-sounds="off" | "on"
//   data-performance="on" | "off"           (Performance mode, for power users: no decorative motion, shaders, halos,
//                                            swarms, glows or idle animation; meters and analysers at a low frame rate;
//                                            contrast and colour unchanged. Not an accessibility setting.)
// Plain DOM code (no React) can use comfortMotionReduced(), comfortCalm(), comfortNoFlashing(), comfortPerformance(),
// comfortFrameInterval() and subscribeComfort().
//
// Panel opacity (new 7 Dec 2026, store v2) is graded, so it is written as CSS variables on <html> instead:
//   --panel-opacity          0.4 to 1, the alpha of --glass        (default 0.8)
//   --panel-opacity-strong   the alpha of --glass-strong, scaled with it: 1 - (1 - p) / 2   (default 0.9)
// Reduce transparency (and the lite and basic capability tiers) override both from CSS, so panels go solid.
// Corner roundness (7 Dec 2026, same store) is written as --radius-scale: 0 to 1.5, default 1; every radius token in
// tokens.css is multiplied by it (pills excepted).

export const COMFORT_VERSION = 2;

/** Panel opacity, in percent: the slider's range and step, and what 'system' resolves to. */
export const PANEL_OPACITY_MIN = 40;
export const PANEL_OPACITY_MAX = 100;
export const PANEL_OPACITY_STEP = 5;
export const PANEL_OPACITY_DEFAULT = 80;

/** A percent from PANEL_OPACITY_MIN to PANEL_OPACITY_MAX, or 'system': the default, raised to fully solid when the OS
 *  asks for reduced transparency. */
export type PanelOpacity = number | 'system';

/** Corner roundness, in percent of the radius tokens: the slider's range, step and default. */
export const CORNER_MIN = 0;
export const CORNER_MAX = 150;
export const CORNER_STEP = 10;
export const CORNER_DEFAULT = 100;
/** Clamp and snap a corner roundness percent. */
export const clampCorners = (n: number) => Math.min(CORNER_MAX, Math.max(CORNER_MIN, Math.round(n / CORNER_STEP) * CORNER_STEP));

/** Clamp and snap a percent to the slider's range and step. */
export const clampPanelOpacity = (n: number) =>
  Math.min(PANEL_OPACITY_MAX, Math.max(PANEL_OPACITY_MIN, Math.round(n / PANEL_OPACITY_STEP) * PANEL_OPACITY_STEP));
export const COMFORT_KEY = 'maia:comfort';

/** 'system' follows the OS setting; 'on' and 'off' override it. */
export type ComfortFollow = 'system' | 'on' | 'off';

export interface ComfortPrefs {
  v: typeof COMFORT_VERSION;
  /** Reduce motion. */
  motion: ComfortFollow;
  /** Reduce transparency and glass. */
  transparency: ComfortFollow;
  /** Higher contrast. */
  contrast: ComfortFollow;
  /** No flashing. 'system' means: on whenever motion is reduced. */
  flashing: ComfortFollow;
  /** Calm visuals: pause background shaders and ambient effects. */
  calm: boolean;
  /** Quiet UI sounds (clicks, ticks, chimes; never the music itself). */
  quietSounds: boolean;
  /** Performance mode: less visual noise for power users (see the header). Separate from the comfort settings. */
  performance: boolean;
  /** Panel opacity: how solid glass panels, docks, menus and dialogs are. */
  panelOpacity: PanelOpacity;
  /** Corner roundness: percent of the radius tokens (0 square, 100 as designed, 150 rounder). Look, not comfort. */
  corners: number;
}

export const defaultComfort = (): ComfortPrefs => ({
  v: COMFORT_VERSION, motion: 'system', transparency: 'system', contrast: 'system', flashing: 'system', calm: false, quietSounds: false, performance: false,
  panelOpacity: 'system', corners: CORNER_DEFAULT,
});

/** What the OS reports. */
export interface ComfortSystem {
  reducedMotion: boolean;
  reducedTransparency: boolean;
  moreContrast: boolean;
}

export const noSystemPrefs: ComfortSystem = { reducedMotion: false, reducedTransparency: false, moreContrast: false };

/** The settings in force once 'system' is folded in. */
export interface ComfortState {
  reduceMotion: boolean;
  reduceTransparency: boolean;
  moreContrast: boolean;
  noFlashing: boolean;
  calm: boolean;
  quietSounds: boolean;
  performance: boolean;
  /** Panel opacity in force, in percent (100 while transparency is reduced). */
  panelOpacity: number;
  /** Corner roundness in force, in percent. */
  corners: number;
}

const follow = (f: ComfortFollow, sys: boolean) => (f === 'system' ? sys : f === 'on');

export function resolveComfort(p: ComfortPrefs, sys: ComfortSystem = noSystemPrefs): ComfortState {
  const reduceMotion = follow(p.motion, sys.reducedMotion);
  const reduceTransparency = follow(p.transparency, sys.reducedTransparency);
  const chosen = p.panelOpacity === 'system' ? (sys.reducedTransparency ? PANEL_OPACITY_MAX : PANEL_OPACITY_DEFAULT) : clampPanelOpacity(p.panelOpacity);
  return {
    reduceMotion,
    reduceTransparency,
    moreContrast: follow(p.contrast, sys.moreContrast),
    noFlashing: p.flashing === 'system' ? reduceMotion : p.flashing === 'on',
    calm: p.calm,
    quietSounds: p.quietSounds,
    performance: p.performance,
    panelOpacity: reduceTransparency ? PANEL_OPACITY_MAX : chosen,
    corners: clampCorners(p.corners),
  };
}

/** The strong glass alpha for a panel alpha (0 to 1): halfway from it to solid, so --glass-strong stays the firmer one. */
export const strongAlpha = (a: number) => Math.round((1 - (1 - a) / 2) * 1000) / 1000;

/** The CSS variables for <html>: --panel-opacity and --panel-opacity-strong (alphas, 0.4 to 1) and --radius-scale
 *  (0 to 1.5). */
export function comfortVars(s: ComfortState): Record<string, string> {
  const a = s.panelOpacity / 100;
  return { '--panel-opacity': String(a), '--panel-opacity-strong': String(strongAlpha(a)), '--radius-scale': String(s.corners / 100) };
}

/** The data attributes for <html> (names without the data- prefix → values). */
export function comfortAttributes(s: ComfortState): Record<string, string> {
  return {
    'data-motion': s.reduceMotion ? 'reduce' : 'full',
    'data-transparency': s.reduceTransparency ? 'reduce' : 'full',
    'data-contrast': s.moreContrast ? 'more' : 'normal',
    'data-flashing': s.noFlashing ? 'off' : 'on',
    'data-calm': s.calm ? 'on' : 'off',
    'data-ui-sounds': s.quietSounds ? 'off' : 'on',
    'data-performance': s.performance ? 'on' : 'off',
  };
}

export const COMFORT_ATTRIBUTES = ['data-motion', 'data-transparency', 'data-contrast', 'data-flashing', 'data-calm', 'data-ui-sounds', 'data-performance'] as const;

/** Is anything turned down from the defaults? (For a dot on the toolbar button.) */
export const comfortActive = (s: ComfortState) => s.reduceMotion || s.reduceTransparency || s.moreContrast || s.noFlashing || s.calm || s.quietSounds;

const isFollow = (v: unknown): v is ComfortFollow => v === 'system' || v === 'on' || v === 'off';
const isOpacity = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Read prefs from JSON text or an object. Anything malformed falls back field by field; never throws. Saved v1 state
 *  (before Panel opacity) keeps every choice and gets panelOpacity 'system', i.e. the new default. */
export function parseComfort(input: unknown): ComfortPrefs {
  let raw: unknown = input;
  if (typeof input === 'string') { try { raw = JSON.parse(input); } catch { raw = null; } }
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = defaultComfort();
  return {
    v: COMFORT_VERSION,
    motion: isFollow(r.motion) ? r.motion : d.motion,
    transparency: isFollow(r.transparency) ? r.transparency : d.transparency,
    contrast: isFollow(r.contrast) ? r.contrast : d.contrast,
    flashing: isFollow(r.flashing) ? r.flashing : d.flashing,
    calm: typeof r.calm === 'boolean' ? r.calm : d.calm,
    quietSounds: typeof r.quietSounds === 'boolean' ? r.quietSounds : d.quietSounds,
    performance: typeof r.performance === 'boolean' ? r.performance : d.performance,
    panelOpacity: r.panelOpacity === 'system' ? 'system' : isOpacity(r.panelOpacity) ? clampPanelOpacity(r.panelOpacity) : d.panelOpacity,
    corners: isOpacity(r.corners) ? clampCorners(r.corners) : d.corners,
  };
}

/** Minimal Storage (localStorage, or a stub in tests). */
interface ComfortStorage { getItem(k: string): string | null; setItem(k: string, v: string): void }

/** A store: get, set, update, subscribe. Persists to storage; other tabs follow through the storage event. */
export function createComfortStore(storage: ComfortStorage | null, key = COMFORT_KEY) {
  let prefs = parseComfort(storage?.getItem(key) ?? null);
  const subs = new Set<(p: ComfortPrefs) => void>();
  const emit = () => subs.forEach((f) => f(prefs));
  return {
    key,
    get: () => prefs,
    set(next: Partial<ComfortPrefs>) {
      prefs = parseComfort({ ...prefs, ...next });
      try { storage?.setItem(key, JSON.stringify(prefs)); } catch { /* quota or private mode: keep in memory */ }
      emit();
    },
    /** Re-read storage (another tab changed it). */
    reload() { prefs = parseComfort(storage?.getItem(key) ?? null); emit(); },
    subscribe(f: (p: ComfortPrefs) => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
export type ComfortStore = ReturnType<typeof createComfortStore>;

/* The page's one store, applied to <html> -------------------------------- */

const mq = (q: string) => (typeof matchMedia === 'undefined' ? null : matchMedia(q));
const QUERIES = {
  reducedMotion: '(prefers-reduced-motion: reduce)',
  reducedTransparency: '(prefers-reduced-transparency: reduce)',
  moreContrast: '(prefers-contrast: more)',
} as const;

export function readSystemComfort(): ComfortSystem {
  return {
    reducedMotion: mq(QUERIES.reducedMotion)?.matches ?? false,
    reducedTransparency: mq(QUERIES.reducedTransparency)?.matches ?? false,
    moreContrast: mq(QUERIES.moreContrast)?.matches ?? false,
  };
}

const safeStorage = (): ComfortStorage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

/** The page's comfort store, saved per machine in localStorage under maia:comfort. Defaults follow the system. */
export const comfort: ComfortStore = createComfortStore(safeStorage());

let state: ComfortState = resolveComfort(comfort.get(), readSystemComfort());
const stateSubs = new Set<(s: ComfortState) => void>();
let installed = false;

function apply() {
  state = resolveComfort(comfort.get(), readSystemComfort());
  if (typeof document !== 'undefined') {
    const el = document.documentElement;
    for (const [k, v] of Object.entries(comfortAttributes(state))) if (el.getAttribute(k) !== v) el.setAttribute(k, v);
    for (const [k, v] of Object.entries(comfortVars(state))) if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v);
  }
  stateSubs.forEach((f) => f(state));
}

/** Start writing the attributes on <html> and following the OS and other tabs. Safe to call many times; every hook and
 *  helper here calls it. Call it once at startup in an app that only uses CSS, so the attributes are there at load. */
export function installComfort(): void {
  if (installed) return;
  installed = true;
  comfort.subscribe(apply);
  for (const q of Object.values(QUERIES)) mq(q)?.addEventListener?.('change', apply);
  if (typeof addEventListener === 'function') addEventListener('storage', (e: StorageEvent) => { if (e.key === comfort.key) comfort.reload(); });
  apply();
}

/** The settings in force now. */
export function comfortState(): ComfortState { installComfort(); return state; }

/** Called whenever the settings in force change (from this page, another tab or the OS). Returns unsubscribe. */
export function subscribeComfort(f: (s: ComfortState) => void): () => void {
  installComfort();
  stateSubs.add(f);
  return () => { stateSubs.delete(f); };
}

/** True when motion should stop. Follows the OS unless the person overrode it here. For plain DOM code. */
export const comfortMotionReduced = () => comfortState().reduceMotion;
/** True when decorative backgrounds, shaders and swarms should pause. */
export const comfortCalm = () => comfortState().calm;
/** True when flashes, strobes and fast brightness swings should be capped. */
export const comfortNoFlashing = () => comfortState().noFlashing;
/** True when UI sounds should stay quiet. */
export const comfortQuietSounds = () => comfortState().quietSounds;

/** Flip Reduce motion between on and off (from wherever it resolves now). For a command or a shortcut. */
export function toggleReduceMotion(): boolean {
  const next = !comfortState().reduceMotion;
  comfort.set({ motion: next ? 'on' : 'off' });
  return next;
}

/** Set Panel opacity: a percent (clamped to 40 to 100, step 5) or 'system'. */
export function setPanelOpacity(v: PanelOpacity): void {
  comfort.set({ panelOpacity: v === 'system' ? 'system' : clampPanelOpacity(v) });
}

/** Set Corner roundness: a percent of the radius tokens (clamped to 0 to 150, step 10). */
export function setCorners(v: number): void {
  comfort.set({ corners: clampCorners(v) });
}

/** Flip Calm visuals. */
export function toggleCalmVisuals(): boolean {
  const next = !comfortState().calm;
  comfort.set({ calm: next });
  return next;
}

/** True in Performance mode: decorative motion, shaders, halos, swarms, glows and idle animation off. */
export const comfortPerformance = () => comfortState().performance;

/** Frames per second meters and analysers draw at in Performance mode. */
export const PERFORMANCE_FPS = 8;

/** Minimum milliseconds between frames for a meter or analyser: 0 normally, 1000 / PERFORMANCE_FPS in Performance mode.
 *  In a rAF loop: `if (now - last < comfortFrameInterval()) return schedule();`. */
export const comfortFrameInterval = () => (comfortState().performance ? 1000 / PERFORMANCE_FPS : 0);

/** Should decorative effects (halos, swarms, background shaders, glows) draw? False when motion is reduced, visuals
 *  are calm or Performance mode is on. */
export const comfortDecor = () => { const s = comfortState(); return !(s.reduceMotion || s.calm || s.performance); };

/** Flip Performance mode. */
export function togglePerformanceMode(): boolean {
  const next = !comfortState().performance;
  comfort.set({ performance: next });
  return next;
}

/** A stand-in for matchMedia('(prefers-reduced-motion: reduce)') that follows the comfort setting (which itself follows
 *  the OS unless overridden): `matches` is live, and 'change' listeners fire when it flips. Swap it in for old code. */
export function comfortMotionQuery(): {
  readonly matches: boolean;
  addEventListener: (type: 'change', f: () => void) => void;
  removeEventListener: (type: 'change', f: () => void) => void;
} {
  installComfort();
  const offs = new Map<() => void, () => void>();
  return {
    get matches() { return comfortMotionReduced(); },
    addEventListener: (_t, f) => {
      let last = comfortMotionReduced();
      offs.set(f, subscribeComfort((s) => { if (s.reduceMotion !== last) { last = s.reduceMotion; f(); } }));
    },
    removeEventListener: (_t, f) => { offs.get(f)?.(); offs.delete(f); },
  };
}
