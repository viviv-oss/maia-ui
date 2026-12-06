// BottomSheet: detent maths (drag, flick, handle, keys, backdrop taps, double tap) and the markup's accessibility.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { BottomSheet, backdropTap, isDoubleTap, handleStep, keyDetent, snapDetent, stepDetent, stepSide } from '../src/components/BottomSheet';

describe('detents', () => {
  test('a slow drag settles by distance (30% of the screen a detent), clamped to peek..full', () => {
    expect(snapDetent('peek', -100, 0.1, 800)).toBe('peek');
    expect(snapDetent('peek', -260, 0.1, 800)).toBe('half');
    expect(snapDetent('peek', -600, 0.1, 800)).toBe('full');
    expect(snapDetent('full', 300, 0.1, 800)).toBe('half');
    expect(snapDetent('half', 900, 0.1, 800)).toBe('peek');
  });
  test('a flick moves one detent in its direction', () => {
    expect(snapDetent('peek', -20, -1.2, 800)).toBe('half');
    expect(snapDetent('half', -20, -1.2, 800)).toBe('full');
    expect(snapDetent('full', 20, 1.2, 800)).toBe('half');
    expect(snapDetent('peek', 20, 1.2, 800)).toBe('peek');
  });
  test('the handle steps up and wraps to peek; in the side layout it opens fully or closes', () => {
    expect(['peek', 'half', 'full'].map((d) => stepDetent(d as never))).toEqual(['half', 'full', 'peek']);
    expect(stepDetent('hidden')).toBe('half');
    expect(stepSide('peek')).toBe('full');
    expect(stepSide('half')).toBe('peek');
  });
  test('the handle\'s next detent follows the layout (its name and its tap use the same one)', () => {
    expect(handleStep('half', false)).toBe('full');
    expect(handleStep('half', true)).toBe('peek');
    expect(handleStep('peek', true)).toBe('full');
  });
  test('keys: up and down move a detent, Escape goes to peek, others are ignored', () => {
    expect(keyDetent('peek', 'ArrowUp')).toBe('half');
    expect(keyDetent('full', 'ArrowUp')).toBeNull();
    expect(keyDetent('full', 'ArrowDown')).toBe('half');
    expect(keyDetent('half', 'Escape')).toBe('peek');
    expect(keyDetent('peek', 'Escape')).toBeNull();
    expect(keyDetent('half', 'a')).toBeNull();
  });
  test('the visuals: a tap goes back to peek, a double tap hides, a tap while hidden brings the peek back', () => {
    expect(backdropTap('full', false)).toBe('peek');
    expect(backdropTap('peek', true)).toBe('hidden');
    expect(backdropTap('hidden', false)).toBe('peek');
    expect(backdropTap('hidden', true)).toBe('peek');
    expect(isDoubleTap(null, 100)).toBe(false);
    expect(isDoubleTap(100, 350)).toBe(true);
    expect(isDoubleTap(100, 500)).toBe(false);
  });
});

describe('markup', () => {
  const html = (d: 'peek' | 'half') => renderToStaticMarkup(<BottomSheet label="Player" detent={d} onDetent={() => {}} peek={<b>now</b>}><p>body</p></BottomSheet>);
  test('a labelled region with its detent; the handle is a button that says what it does', () => {
    const h = html('peek');
    expect(h).toContain('role="region"');
    expect(h).toContain('aria-label="Player"');
    expect(h).toContain('data-detent="peek"');
    expect(h).toMatch(/<button type="button" class="bsheet-handle" aria-expanded="false" aria-label="Player: closed. Show more"/);
    expect(h).toContain('<b>now</b>');
  });
  test('the body is inert and hidden from screen readers while closed, open from half', () => {
    expect(html('peek')).toMatch(/class="bsheet-body" inert="" aria-hidden="true"/);
    const open = html('half');
    expect(open).not.toContain('inert');
    expect(open).toContain('aria-expanded="true"');
  });
});
