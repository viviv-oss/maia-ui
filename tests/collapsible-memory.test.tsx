// Collapsible's storageKey: closed by default, remembers open or closed on this machine, the saved choice beats defaultOpen.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Collapsible, collapsibleRemembered, rememberCollapsible } from '../src/components/Extras';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe('collapsible memory', () => {
  test('nothing saved is undefined; saved values read back', () => {
    const s = mem();
    expect(collapsibleRemembered('a', s)).toBeUndefined();
    rememberCollapsible('a', true, s);
    expect(collapsibleRemembered('a', s)).toBe(true);
    rememberCollapsible('a', false, s);
    expect(collapsibleRemembered('a', s)).toBe(false);
  });
  test('no storage is undefined and writing does not throw', () => {
    expect(collapsibleRemembered('a', null)).toBeUndefined();
    expect(() => rememberCollapsible('a', true, null)).not.toThrow();
  });
  test('a broken storage does not throw', () => {
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(collapsibleRemembered('a', bad)).toBeUndefined();
    expect(() => rememberCollapsible('a', true, bad)).not.toThrow();
  });
  test('without a saved choice it follows defaultOpen (closed by default)', () => {
    expect(renderToStaticMarkup(<Collapsible title="T" storageKey="nothing-saved">body</Collapsible>)).toContain('aria-expanded="false"');
    expect(renderToStaticMarkup(<Collapsible title="T" storageKey="nothing-saved" defaultOpen>body</Collapsible>)).toContain('aria-expanded="true"');
  });
});
