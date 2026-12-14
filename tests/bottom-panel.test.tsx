import { describe, expect, test } from 'bun:test';
import { BOTTOM_DEFAULT, BOTTOM_MAX, BOTTOM_MIN, BOTTOM_STRIP, bottomKeyHeight, bottomPanel, bottomReserve, clampBottomHeight, readBottom } from '../src/components/BottomPanel';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('BottomPanel state', () => {
  test('height stays inside the limits and 70% of the view', () => {
    expect(clampBottomHeight(10)).toBe(BOTTOM_MIN);
    expect(clampBottomHeight(9999)).toBe(BOTTOM_MAX);
    expect(clampBottomHeight(500, 600)).toBe(420);
    expect(clampBottomHeight(NaN)).toBe(BOTTOM_DEFAULT);
  });
  test('reads a bad save defensively', () => {
    expect(readBottom('x')).toEqual({ open: false, mode: 'docked', height: BOTTOM_DEFAULT, at: null, full: false });
    expect(readBottom({ open: true, mode: 'weird', height: 400, at: { x: 1, y: 2 } })).toEqual({ open: true, mode: 'docked', height: 400, at: { x: 1, y: 2 }, full: false });
  });
  test('keys: up grows, down shrinks, shift is big, Home and End are the ends', () => {
    expect(bottomKeyHeight(300, 'ArrowUp', false)).toBe(308);
    expect(bottomKeyHeight(300, 'ArrowDown', true)).toBe(220);
    expect(bottomKeyHeight(300, 'Home', false)).toBe(BOTTOM_MIN);
    expect(bottomKeyHeight(300, 'End', false)).toBe(BOTTOM_MAX);
    expect(bottomKeyHeight(300, 'x', false)).toBeNull();
  });
  test('the page keeps room only when pushing, open and docked or collapsed', () => {
    const s = readBottom({ open: true, mode: 'docked', height: 320 });
    expect(bottomReserve(s, true)).toBe(320);
    expect(bottomReserve(s, false)).toBe(0);
    expect(bottomReserve({ ...s, mode: 'strip' }, true)).toBe(BOTTOM_STRIP);
    expect(bottomReserve({ ...s, mode: 'floating' }, true)).toBe(0);
    expect(bottomReserve({ ...s, open: false }, true)).toBe(0);
  });
  test('the store remembers and notifies', () => {
    const st = mem();
    const p = bottomPanel('t.bottom', {}, st);
    let n = 0; p.subscribe(() => { n++; });
    p.open(); p.set({ mode: 'strip', height: 400 });
    expect(p.get()).toMatchObject({ open: true, mode: 'strip', height: 400 });
    expect(n).toBe(2);
    expect(JSON.parse(st.getItem('t.bottom')!).mode).toBe('strip');
  });
});
