// New in maia-ui (not in merope @ snapshot/flow-engine), 7 Dec 2026. The settings model for holo foil: what an app saves and
// hands to HoloFoil. Plain code (no React): clamp, parse, a small store over any storage, and the props for HoloFoil.
// Docs: docs/holo-foil.md.
export interface FoilSettings {
  /** Draw the foil at all. */
  enabled: boolean;
  /** 0..1, how strong the foil shows. */
  strength: number;
  /** 0..360, colour shift around the wheel. */
  hue: number;
  /** 0.25..2, how fast the foil follows and slides (1 is normal). */
  speed: number;
  /** The card leans toward the pointer. */
  lean: boolean;
}

export const DEFAULT_FOIL: FoilSettings = { enabled: true, strength: 0.42, hue: 0, speed: 1, lean: true };

const num = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

/** Clamp every field into range, falling back field by field to `base`. */
export function clampFoil(v: unknown, base: FoilSettings = DEFAULT_FOIL): FoilSettings {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return {
    enabled: typeof o.enabled === 'boolean' ? o.enabled : base.enabled,
    strength: num(o.strength, 0, 1, base.strength),
    hue: Math.round(num(o.hue, 0, 360, base.hue)),
    speed: num(o.speed, 0.25, 2, base.speed),
    lean: typeof o.lean === 'boolean' ? o.lean : base.lean,
  };
}

export function parseFoil(raw: string | null | undefined, base: FoilSettings = DEFAULT_FOIL): FoilSettings {
  try { return clampFoil(raw ? JSON.parse(raw) : {}, base); } catch { return { ...base }; }
}

/** The props HoloFoil takes for a settings object. */
export const foilProps = (s: FoilSettings) => ({ enabled: s.enabled, strength: s.strength, hue: s.hue, speed: s.speed, tilt: s.lean ? 6 : 0 });

export const sameFoil = (a: FoilSettings, b: FoilSettings) => a.enabled === b.enabled && a.strength === b.strength && a.hue === b.hue && a.speed === b.speed && a.lean === b.lean;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** A settings store over any storage (localStorage, a Map in tests): get, set (a patch), reset, subscribe. Saved as JSON. */
export function createFoilStore(storage: Store | null, key: string, base: FoilSettings = DEFAULT_FOIL) {
  const subs = new Set<() => void>();
  let cur: FoilSettings | null = null;
  const read = () => { try { return parseFoil(storage?.getItem(key), base); } catch { return { ...base }; } };
  const get = () => (cur ??= read());
  const write = (next: FoilSettings) => { cur = next; try { storage?.setItem(key, JSON.stringify(next)); } catch { /* private mode */ } subs.forEach((f) => f()); };
  return {
    get,
    set: (patch: Partial<FoilSettings>) => write(clampFoil({ ...get(), ...patch }, base)),
    reset: () => write({ ...base }),
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  };
}
export type FoilStore = ReturnType<typeof createFoilStore>;
