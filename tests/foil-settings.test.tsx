// Holo foil settings (new in maia-ui): clamp, parse, the store, HoloFoil's hue and speed, and the controls' markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_FOIL, FoilControls, HoloFoil, clampFoil, createFoilStore, foilProps, foilRate, parseFoil, sameFoil } from '../src/index';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

describe('clampFoil and parseFoil', () => {
  test('every field is clamped into range', () => {
    expect(clampFoil({ strength: 9, hue: 999, speed: 0, enabled: false, lean: false })).toEqual({ enabled: false, strength: 1, hue: 360, speed: 0.25, lean: false });
    expect(clampFoil({ strength: -1, speed: 50 })).toMatchObject({ strength: 0, speed: 2 });
  });
  test('junk falls back field by field', () => {
    expect(clampFoil({ strength: 'x', hue: null, enabled: 'yes' })).toEqual(DEFAULT_FOIL);
    expect(parseFoil('{not json')).toEqual(DEFAULT_FOIL);
    expect(parseFoil(null)).toEqual(DEFAULT_FOIL);
    expect(parseFoil('{"hue":120}')).toEqual({ ...DEFAULT_FOIL, hue: 120 });
  });
});

describe('createFoilStore', () => {
  test('set patches and saves, reset goes back, subscribers hear both', () => {
    const s = mem(), st = createFoilStore(s, 'k');
    let n = 0; st.subscribe(() => n++);
    expect(st.get()).toEqual(DEFAULT_FOIL);
    st.set({ strength: 0.9, hue: 200 });
    expect(JSON.parse(s.m.get('k')!)).toMatchObject({ strength: 0.9, hue: 200 });
    expect(createFoilStore(s, 'k').get().hue).toBe(200);
    st.reset();
    expect(st.get()).toEqual(DEFAULT_FOIL);
    expect(n).toBe(2);
  });
  test('no storage still works in memory', () => {
    const st = createFoilStore(null, 'k');
    st.set({ enabled: false });
    expect(st.get().enabled).toBe(false);
  });
});

describe('foilProps, sameFoil, foilRate', () => {
  test('lean off holds the tilt at 0', () => {
    expect(foilProps({ ...DEFAULT_FOIL, lean: false }).tilt).toBe(0);
    expect(foilProps(DEFAULT_FOIL).tilt).toBe(6);
  });
  test('sameFoil compares every field', () => {
    expect(sameFoil(DEFAULT_FOIL, { ...DEFAULT_FOIL })).toBe(true);
    expect(sameFoil(DEFAULT_FOIL, { ...DEFAULT_FOIL, hue: 5 })).toBe(false);
  });
  test('a faster shimmer eases faster, within limits', () => {
    expect(foilRate(2)).toBeGreaterThan(foilRate(1));
    expect(foilRate(0.25)).toBeLessThan(foilRate(1));
    expect(foilRate(NaN)).toBeCloseTo(0.18);
    expect(foilRate(100)).toBeLessThanOrEqual(0.6);
  });
});

describe('HoloFoil hue and speed', () => {
  test('they reach the element as variables, clamped', () => {
    const h = renderToStaticMarkup(<HoloFoil mode="live" hue={120.4} speed={9}>x</HoloFoil>);
    expect(h).toContain('--hf-hue:120deg');
    expect(h).toContain('--hf-speed:2');
  });
});

describe('FoilControls', () => {
  test('all rows when on, with a Reset that is off at the defaults', () => {
    const h = renderToStaticMarkup(<FoilControls value={DEFAULT_FOIL} onChange={() => {}} onReset={() => {}} />);
    for (const t of ['Holo Foil', 'Strength', 'Hue Shift', 'Shimmer Speed', 'Lean Toward the Pointer', 'Reset']) expect(h).toContain(t);
    expect(h).toMatch(/<button[^>]*disabled[^>]*>Reset/);
  });
  test('quick keeps on/off and strength only; off hides the sliders', () => {
    const q = renderToStaticMarkup(<FoilControls quick value={DEFAULT_FOIL} onChange={() => {}} />);
    expect(q).toContain('Strength');
    expect(q).not.toContain('Hue Shift');
    const off = renderToStaticMarkup(<FoilControls value={{ ...DEFAULT_FOIL, enabled: false }} onChange={() => {}} />);
    expect(off).not.toContain('Strength');
  });
});
