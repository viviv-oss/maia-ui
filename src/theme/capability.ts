// maia-ui capability tiers, new in maia-ui (not in merope; 7 Dec 2026): what this browser and device can run, decided once at load,
// sorted into three tiers so an older phone or browser gets a page that works instead of a blank one.
//
//   full   everything the app offers.
//   lite   the app works; heavy visuals become still ones (shaders, scroll effects, glass blur, idle motion). Picked
//          for no WebGL2, an older engine (no CSS :has() or color-mix(): Safari before 15.4 / 16.2, Chrome before
//          105 / 111), fewer than 4 cores, 2 GB of memory or less, or Data Saver.
//   basic  the plain page: prerendered words and links, no visuals, no motion, no optional scripts. Picked when the
//          platform itself is missing (no CSS custom properties, no IntersectionObserver), 1 GB of memory or less, or
//          when the app's own script could not start (public boot script, see capability-boot.js).
//
// Reduced motion never changes the tier (lite drops features; reduced motion only stills them). `still` folds both:
// true when the tier is below full or motion is reduced, so a canvas draws one frame or none.
//
// The tier is written on <html> before the first paint by the classic boot script (src/capability-boot.js, plain ES5)
// and again here, so stylesheets can use it at once:
//   data-tier="full" | "lite" | "basic"      class tier-full | tier-lite | tier-basic
//   data-tier-source="auto" | "chosen"       (chosen: a ?lite=1 / ?tier= link or the setting)
//   data-still="on" | "off"
//   class no-<feature> for each missing feature (no-webgl2, no-css-has, no-color-mix, no-audio-worklet, ...)
//
// Manual override, saved per machine in localStorage under maia:capability: "auto" (default), "full", "lite", "basic".
// A link with ?lite=1 saves lite, ?lite=0 saves auto, ?tier=full|lite|basic|auto saves that. The setting is
// CapabilityControl (components/Capability.tsx). The pure parts (pickCapability, parseOverride) are tested against the
// boot script so the two never disagree.

export type CapabilityTier = 'full' | 'lite' | 'basic';
export type CapabilityOverride = 'auto' | CapabilityTier;

export const CAPABILITY_KEY = 'maia:capability';
export const CAPABILITY_TIERS: readonly CapabilityTier[] = ['full', 'lite', 'basic'];

/** What the browser and device report. Numbers are null where the browser does not say. */
export interface CapabilityFeatures {
  cssVars: boolean;
  intersectionObserver: boolean;
  resizeObserver: boolean;
  webAudio: boolean;
  audioWorklet: boolean;
  webgl: boolean;
  webgl2: boolean;
  offscreenCanvas: boolean;
  mse: boolean;
  wasm: boolean;
  cssHas: boolean;
  cssContainer: boolean;
  cssColorMix: boolean;
  cssBackdrop: boolean;
  cssDvh: boolean;
  scrollTimeline: boolean;
  cores: number | null;
  memory: number | null;
  saveData: boolean;
  reducedMotion: boolean;
}

/** Everything present: what a server render and tests start from. */
export const FULL_FEATURES: CapabilityFeatures = {
  cssVars: true, intersectionObserver: true, resizeObserver: true, webAudio: true, audioWorklet: true, webgl: true, webgl2: true,
  offscreenCanvas: true, mse: true, wasm: true, cssHas: true, cssContainer: true, cssColorMix: true, cssBackdrop: true, cssDvh: true,
  scrollTimeline: true, cores: null, memory: null, saveData: false, reducedMotion: false,
};

/** The class name written on <html> for each missing feature. */
export const MISSING_CLASS: Readonly<Record<Exclude<keyof CapabilityFeatures, 'cores' | 'memory' | 'saveData' | 'reducedMotion'>, string>> = {
  cssVars: 'no-css-vars', intersectionObserver: 'no-intersection-observer', resizeObserver: 'no-resize-observer',
  webAudio: 'no-web-audio', audioWorklet: 'no-audio-worklet', webgl: 'no-webgl', webgl2: 'no-webgl2',
  offscreenCanvas: 'no-offscreen-canvas', mse: 'no-mse', wasm: 'no-wasm', cssHas: 'no-css-has', cssContainer: 'no-container-queries',
  cssColorMix: 'no-color-mix', cssBackdrop: 'no-backdrop-filter', cssDvh: 'no-dvh', scrollTimeline: 'no-scroll-timeline',
};

export interface CapabilityPick {
  tier: CapabilityTier;
  /** The tier the device would get on its own (what "auto" means here). */
  auto: CapabilityTier;
  source: 'auto' | 'chosen';
  /** Why auto picked below full, in a few plain words each. Empty for full. */
  why: string[];
  /** Below full, or motion reduced: draw still visuals. */
  still: boolean;
  features: CapabilityFeatures;
}

/** The tier for a set of features. Pure: tests feed it old devices. `override` is the saved or linked choice. */
export function pickCapability(f: CapabilityFeatures, override: CapabilityOverride = 'auto'): CapabilityPick {
  const basic: string[] = [];
  if (!f.cssVars) basic.push('no CSS custom properties');
  if (!f.intersectionObserver) basic.push('no IntersectionObserver');
  if (f.memory !== null && f.memory <= 1) basic.push(`${f.memory} GB memory`);
  const lite: string[] = [];
  if (!f.webgl2) lite.push(f.webgl ? 'WebGL 1 only' : 'no WebGL');
  if (!f.cssHas || !f.cssColorMix) lite.push('an older browser engine');
  if (f.cores !== null && f.cores < 4) lite.push(`${f.cores} cores`);
  if (f.memory !== null && f.memory > 1 && f.memory <= 2) lite.push(`${f.memory} GB memory`);
  if (f.saveData) lite.push('Data Saver on');
  const auto: CapabilityTier = basic.length ? 'basic' : lite.length ? 'lite' : 'full';
  const why = basic.length ? basic : lite;
  const tier = override === 'auto' ? auto : override;
  return { tier, auto, source: override === 'auto' ? 'auto' : 'chosen', why, still: tier !== 'full' || f.reducedMotion, features: f };
}

const OVERRIDES: readonly string[] = ['auto', 'full', 'lite', 'basic'];
const isOverride = (v: unknown): v is CapabilityOverride => typeof v === 'string' && OVERRIDES.includes(v);

/** Read the saved choice (anything else is auto). */
export const parseOverride = (v: unknown): CapabilityOverride => (isOverride(v) ? v : 'auto');

/** What a link asks for: ?lite=1 (lite), ?lite=0 (auto), ?tier=<auto|full|lite|basic>. Null when it asks nothing. */
export function overrideFromSearch(search: string): CapabilityOverride | null {
  const q = new URLSearchParams(search);
  const t = q.get('tier');
  if (t !== null && isOverride(t)) return t;
  const l = q.get('lite');
  if (l === null) return null;
  return l === '0' || l === 'false' || l === 'off' ? 'auto' : 'lite';
}

/** The attributes for <html>. */
export function capabilityAttributes(p: CapabilityPick): Record<string, string> {
  return { 'data-tier': p.tier, 'data-tier-source': p.source, 'data-still': p.still ? 'on' : 'off' };
}

/** The classes for <html>: tier-<tier> and no-<feature> for each missing one. */
export function capabilityClasses(p: CapabilityPick): string[] {
  const out = [`tier-${p.tier}`];
  for (const [k, cls] of Object.entries(MISSING_CLASS)) if (!p.features[k as keyof typeof MISSING_CLASS]) out.push(cls);
  return out;
}

/* Detection (browser only) ------------------------------------------------ */

const supports = (q: string) => { try { return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports(q); } catch { return false; } };
const glOk = (kind: 'webgl' | 'webgl2') => {
  try { return typeof document !== 'undefined' && !!document.createElement('canvas').getContext(kind); } catch { return false; }
};

/** What this browser has. No side effects beyond two throwaway canvases. Outside a browser: FULL_FEATURES. */
export function detectCapabilities(): CapabilityFeatures {
  if (typeof window === 'undefined' || typeof document === 'undefined') return { ...FULL_FEATURES };
  const w = window as unknown as Record<string, unknown>;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const AC = (w.AudioContext ?? w.webkitAudioContext) as { prototype?: object } | undefined;
  return {
    cssVars: supports('--a: 0'),
    intersectionObserver: typeof w.IntersectionObserver === 'function',
    resizeObserver: typeof w.ResizeObserver === 'function',
    webAudio: !!AC,
    audioWorklet: typeof w.AudioWorkletNode === 'function' && !!AC && 'audioWorklet' in (AC.prototype ?? {}),
    webgl: glOk('webgl'),
    webgl2: glOk('webgl2'),
    offscreenCanvas: typeof w.OffscreenCanvas === 'function',
    mse: typeof w.MediaSource === 'function' || typeof w.ManagedMediaSource === 'function',
    wasm: typeof WebAssembly === 'object' && typeof WebAssembly.validate === 'function',
    cssHas: supports('selector(:has(a))'),
    cssContainer: supports('container-type: inline-size'),
    cssColorMix: supports('color: color-mix(in srgb, red, blue)'),
    cssBackdrop: supports('backdrop-filter: blur(1px)') || supports('-webkit-backdrop-filter: blur(1px)'),
    cssDvh: supports('height: 1dvh'),
    scrollTimeline: supports('animation-timeline: scroll()'),
    cores: typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 ? nav.hardwareConcurrency : null,
    memory: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    saveData: nav.connection?.saveData === true,
    reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

/* The page's one pick, applied to <html> ---------------------------------- */

interface BootResult { features?: CapabilityFeatures; failed?: boolean }
const bootResult = (): BootResult | null =>
  typeof window === 'undefined' ? null : ((window as unknown as { __maiaCaps?: BootResult }).__maiaCaps ?? null);

const storage = (): Storage | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
const readSaved = (): CapabilityOverride => { try { return parseOverride(storage()?.getItem(CAPABILITY_KEY)); } catch { return 'auto'; } };

let features: CapabilityFeatures | null = null;
let saved: CapabilityOverride = 'auto';
let pick: CapabilityPick = pickCapability(FULL_FEATURES);
let installed = false;
const subs = new Set<(p: CapabilityPick) => void>();

function apply() {
  const f = features ?? FULL_FEATURES;
  // The boot script saw the app's own script fail: stay basic whatever was chosen.
  pick = bootResult()?.failed ? { ...pickCapability(f, 'basic'), source: 'auto' } : pickCapability(f, saved);
  if (typeof document !== 'undefined') {
    const el = document.documentElement;
    for (const [k, v] of Object.entries(capabilityAttributes(pick))) if (el.getAttribute(k) !== v) el.setAttribute(k, v);
    const on = new Set(capabilityClasses(pick));
    for (const t of CAPABILITY_TIERS) el.classList.toggle(`tier-${t}`, t === pick.tier);
    for (const cls of Object.values(MISSING_CLASS)) el.classList.toggle(cls, on.has(cls));
  }
  subs.forEach((s) => s(pick));
}

/** Detect once, read the link and the saved choice, write <html>'s attributes and classes. Safe to call many times. */
export function installCapability(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  features = bootResult()?.features ?? detectCapabilities();
  saved = readSaved();
  const linked = overrideFromSearch(location.search);
  if (linked) { saved = linked; try { storage()?.setItem(CAPABILITY_KEY, linked); } catch { /* private mode */ } }
  if (typeof matchMedia === 'function') {
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => { if (features) { features = { ...features, reducedMotion: e.matches }; apply(); } });
  }
  addEventListener('storage', (e: StorageEvent) => { if (e.key === CAPABILITY_KEY) { saved = parseOverride(e.newValue); apply(); } });
  apply();
}

/** The pick in force now (full with every feature outside a browser). */
export function capability(): CapabilityPick { installCapability(); return pick; }

/** The saved choice: auto, full, lite or basic. */
export function capabilityOverride(): CapabilityOverride { installCapability(); return saved; }

/** Change the saved choice; applies at once (a canvas already running may need its own restart, see useCapability). */
export function setCapabilityOverride(o: CapabilityOverride): void {
  installCapability();
  saved = parseOverride(o);
  try { storage()?.setItem(CAPABILITY_KEY, saved); } catch { /* private mode */ }
  apply();
}

/** Called whenever the pick changes. Returns unsubscribe. */
export function subscribeCapability(f: (p: CapabilityPick) => void): () => void {
  installCapability();
  subs.add(f);
  return () => { subs.delete(f); };
}

/** Tell the boot script the app's own script started, so its watchdog stands down. Call first thing in the entry. */
export function markBooted(): void {
  if (typeof window !== 'undefined') (window as unknown as { __maiaBooted?: boolean }).__maiaBooted = true;
}

/** True below full or with motion reduced: draw one still frame (or none). For plain DOM and canvas code. */
export const capabilityStill = () => capability().still;
