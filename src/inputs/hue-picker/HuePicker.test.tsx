// HuePicker: the keys (pure) and its radio-group markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const COLORS = ['#f00', '#0f0', '#00f'];

describe('hueStep', () => {
  test('arrows move and wrap, Home and End jump; Auto is -1 when there is one', () => {
    expect(ui.hueStep('ArrowRight', 0, 3, false)).toBe(1);
    expect(ui.hueStep('ArrowRight', 2, 3, false)).toBe(0);
    expect(ui.hueStep('ArrowLeft', 0, 3, false)).toBe(2);
    expect(ui.hueStep('ArrowLeft', 0, 3, true)).toBe(-1);
    expect(ui.hueStep('ArrowRight', 2, 3, true)).toBe(-1);
    expect(ui.hueStep('Home', 2, 3, true)).toBe(-1);
    expect(ui.hueStep('End', -1, 3, true)).toBe(2);
    expect(ui.hueStep('a', 0, 3, false)).toBeNull();
  });
});

describe('HuePicker', () => {
  test('is a named radio group with one checked swatch, the only one in the tab order', () => {
    const out = html(<ui.HuePicker label="Colour of sosos" colors={COLORS} value={1} onChange={noop} />);
    expect(out).toContain('role="radiogroup" aria-label="Colour of sosos"');
    expect(out.match(/role="radio"/g)!.length).toBe(3);
    expect(out.match(/aria-checked="true"/g)!.length).toBe(1);
    expect(out).toMatch(/aria-checked="true" aria-label="Colour 2"[^>]*tabindex="0"/);
  });
  test('an Auto swatch comes first and is picked by -1', () => {
    const out = html(<ui.HuePicker label="Colour" colors={COLORS} value={-1} onChange={noop} auto="By Position" autoColor="#888" />);
    expect(out.match(/role="radio"/g)!.length).toBe(4);
    expect(out).toMatch(/data-index="-1" data-auto="true" aria-checked="true" aria-label="By Position"/);
  });
});
