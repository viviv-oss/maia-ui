// maia-ui tests for the gallery's Playground model: the registry draws with PropFields, a panel goes to a link and
// back, bad links fall back safely, reordering, and the code it copies.
import { describe, expect, test } from 'bun:test';
import * as m from '../gallery/playground-model';

describe('registry', () => {
  test('every kind has a name, a component and fields with ids', () => {
    for (const e of m.REGISTRY) {
      expect(e.name.length).toBeGreaterThan(0);
      expect(e.component).toMatch(/^[A-Z]/);
      expect(new Set(e.fields.map((f) => f.id)).size).toBe(e.fields.length);
    }
    expect(m.REGISTRY.map((e) => e.kind)).toEqual(expect.arrayContaining(['dial', 'slider', 'select', 'divider', 'toggle', 'button']));
  });
  test('a new item starts at its defaults', () => {
    const i = m.newItem('dial');
    expect(i.props).toEqual({ label: 'Drive', value: 40, size: 64, disabled: false });
  });
});

describe('link', () => {
  test('a panel goes to a link and comes back the same, with any characters', () => {
    const s: m.PlayState = { ...m.START, title: 'Klang · ozo ✨', brand: 'ozo', width: 'free', free: 640, tokens: { '--accent': '#ff8fd6' } };
    const back = m.decode(m.encode(s));
    expect(back).toEqual(s);
    expect(m.encode(s)).toMatch(/^[\w-]+$/);
  });
  test('a broken link is null; unknown parts fall back', () => {
    expect(m.decode('%%%')).toBeNull();
    const s = m.sanitize({ brand: 'acme', width: 'huge', free: 5, frame: 'x', items: [{ kind: 'nope' }, { kind: 'toggle', props: { label: 'A' } }],
      tokens: { '--accent': 'red', color: 'blue', '--x': 'a;}body{' } });
    expect(s.brand).toBe(m.START.brand);
    expect(s.width).toBe(m.START.width);
    expect(s.free).toBe(m.START.free);
    expect(s.frame).toBe(m.START.frame);
    expect(s.items).toHaveLength(1);
    expect(s.items[0].props.label).toBe('A');
    expect(s.items[0].props.checked).toBe(true); // filled from the defaults
    expect(s.tokens).toEqual({ '--accent': 'red' }); // not a custom property, or CSS that breaks out: dropped
  });
});

describe('arranging', () => {
  test('move shifts one place, clamped at the ends', () => {
    expect(m.move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(m.move([1, 2, 3], 2, -1)).toEqual([1, 3, 2]);
    expect(m.move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
    expect(m.move([1, 2, 3], 0, -5)).toEqual([1, 2, 3]);
  });
});

describe('code', () => {
  test('the panel is JSX with its imports; the tokens are CSS', () => {
    const s: m.PlayState = { ...m.START, items: [m.newItem('slider'), { ...m.newItem('button'), props: { text: 'Go', variant: 'pill', size: 'sm', danger: false } }] };
    const code = m.panelCode(s);
    expect(code).toContain("import { GlassCard, PillButton, Slider } from 'maia-ui';");
    expect(code).toContain('<Slider look="hardware" label="Cutoff" value={60}');
    expect(code).toContain('<PillButton size="sm">Go</PillButton>');
    const float = m.panelCode({ ...s, frame: 'float', title: 'Mix' });
    expect(float).toContain('<FloatPanel id="panel" title="Mix" defaultOpen>');
    expect(m.tokensCode({ ...s, brand: 'generic', tokens: { '--accent': '#fff' } })).toBe(':root {\n  --accent: #fff;\n}');
  });
});
