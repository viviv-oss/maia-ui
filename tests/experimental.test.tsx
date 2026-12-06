// maia-ui tests for the Experimental switch: parsing, merging items, seen and unseen, the store, attributes and markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };
const A: ui.ExperimentalItem = { id: 'a', name: 'Shader graph', where: 'Playground', note: 'Patch shaders as feeds', added_at: '2026-12-06' };
const B: ui.ExperimentalItem = { id: 'b', name: 'Webcam feed', where: 'Shader page', added_at: '2026-12-07' };

describe('parseExperimental', () => {
  test('defaults off, nothing seen', () => {
    expect(ui.parseExperimental(null)).toEqual({ v: 1, on: false, seen: [] });
    expect(ui.parseExperimental('{bad')).toEqual({ v: 1, on: false, seen: [] });
  });
  test('reads on and dedupes seen', () => {
    expect(ui.parseExperimental({ on: true, seen: ['a', 'a', 3, 'b'] })).toEqual({ v: 1, on: true, seen: ['a', 'b'] });
    expect(ui.parseExperimental({ on: 'yes' }).on).toBe(false);
  });
});

describe('items', () => {
  test('merge by id, drop malformed', () => {
    const m = ui.mergeExperimentalItems([A], [{ ...A, name: 'Graph' }, B, { id: 'x' }, null]);
    expect(m.map((i) => i.id)).toEqual(['a', 'b']);
    expect(m[0]!.name).toBe('Graph');
  });
  test('unseen newest first; seen in the list counts', () => {
    const s = ui.resolveExperimental(ui.defaultExperimental(), [A, B]);
    expect(s.unseen.map((i) => i.id)).toEqual(['b', 'a']);
    const s2 = ui.resolveExperimental(ui.defaultExperimental(), [A, { ...B, seen: true }]);
    expect(s2.unseen.map((i) => i.id)).toEqual(['a']);
    expect(s2.seen).toEqual(['b']);
  });
  test('attributes', () => {
    expect(ui.experimentalAttributes(ui.resolveExperimental({ v: 1, on: true, seen: [] }, [A]))).toEqual({ 'data-experimental': 'on', 'data-experimental-new': 'yes' });
    expect(ui.experimentalAttributes(ui.resolveExperimental(ui.defaultExperimental(), []))).toEqual({ 'data-experimental': 'off', 'data-experimental-new': 'no' });
  });
});

describe('store', () => {
  test('set, register, markSeen persist and notify', () => {
    const st = mem();
    const s = ui.createExperimentalStore(st);
    let calls = 0;
    s.subscribe(() => { calls++; });
    s.set(true);
    s.register([A, B]);
    expect(s.state().unseen.length).toBe(2);
    s.markSeen('a');
    expect(s.state().unseen.map((i) => i.id)).toEqual(['b']);
    expect(JSON.parse(st.m.get(ui.EXPERIMENTAL_KEY)!)).toEqual({ v: 1, on: true, seen: ['a'] });
    expect(calls).toBe(3);
    s.set(true); s.markSeen('a');
    expect(calls).toBe(3);
    const again = ui.createExperimentalStore(st);
    expect(again.state().on).toBe(true);
  });
  test('page helpers toggle', () => {
    const was = ui.experimentalOn();
    expect(ui.toggleExperimental()).toBe(!was);
    ui.setExperimental(was);
    expect(ui.experimentalOn()).toBe(was);
  });
});

describe('markup', () => {
  test('row toggle, icon toggle, badge and gate', () => {
    ui.setExperimental(false);
    ui.registerExperimental([{ ...A, id: 'mk' }]);
    const row = renderToStaticMarkup(<ui.ExperimentalToggle />);
    expect(row).toContain('role="switch"');
    expect(row).toContain('Experimental');
    expect(row).toContain('New: Shader graph · Playground — Patch shaders as feeds');
    expect(row).toContain('exp-glow');
    const icon = renderToStaticMarkup(<ui.ExperimentalToggle variant="icon" />);
    expect(icon).toContain('aria-label="Experimental"');
    expect(renderToStaticMarkup(<ui.ExperimentalBadge id="mk" />)).toContain('new');
    expect(renderToStaticMarkup(<ui.ExperimentalBadge />)).not.toContain('>new<');
    expect(renderToStaticMarkup(<ui.Experimental fallback={<i>off</i>}><b>on</b></ui.Experimental>)).toBe('<i>off</i>');
    ui.setExperimental(true);
    expect(renderToStaticMarkup(<ui.Experimental><b>on</b></ui.Experimental>)).toBe('<b>on</b>');
    ui.setExperimental(false);
  });
});
