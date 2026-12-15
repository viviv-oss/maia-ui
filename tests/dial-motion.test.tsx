// maia-ui tests for the Dial family's motion (15 Dec 2026, "the indicator moves a little faster than the fill catches
// up"): the fill and its indicator read one value in the same frame, nothing on them transitions while it is moved by
// hand, the glow is no per-move filter, and a control re-renders only when what it shows changes.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const noop = () => {};
/** A stylesheet with its relative @imports inlined, so rules split into a control's folder (docs/PARADIGM.md) still count. */
const inlined = (path: string): string => readFileSync(path, 'utf8')
  .replace(/@import "(\.{1,2}\/[^"]+)";/g, (_, rel: string) => inlined(join(dirname(path), rel)));
const read = (f: string) => inlined(join(import.meta.dir, '../src/styles', f));
const studio = read('studio.css');
const hw = read('hardware-slider.css');
/** Every declaration block whose selector mentions `part`, as "selector { body }". */
const rules = (css: string, part: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+\{[^{}]*\}/g)?.filter((r) => r.split('{')[0].includes(part)) ?? [];

describe('the fill and the indicator read one value', () => {
  test('Dial and the hardware Knob put --dial-t on the dial, and draw neither the dash nor the turn themselves', () => {
    for (const out of [
      renderToStaticMarkup(<ui.Dial label="Drive" value={25} onChange={noop} />),
      renderToStaticMarkup(<ui.Knob label="Drive" value={25} min={0} max={100} display="25" look="hardware" onChange={noop} />),
    ]) {
      expect(out).toContain('--dial-t:0.25');
      expect(out).not.toMatch(/class="dial-tick"[^>]*style=/);
      expect(out).not.toMatch(/class="dial-(fill|glow)"[^>]*stroke-dasharray/);
    }
  });
  test('the fill, its glow and the tick all derive from --dial-t', () => {
    expect(studio).toContain('.dial-fill, .dial-glow { fill: none; stroke-linecap: round; stroke-dasharray: calc(var(--dial-t) * var(--dial-sweep)) var(--dial-round); }');
    expect(studio).toContain('transform: rotate(calc(-135deg + var(--dial-t) * 270deg))');
    expect(studio).toContain("@property --dial-t { syntax: '<number>'");
  });
  test('HardwareSlider: the fill and the thumb both read --_hs-*', () => {
    const out = renderToStaticMarkup(<ui.HardwareSlider label="Mix" value={0.3} min={0} max={1} onChange={noop} />);
    expect(out).toContain('--_hs-t:0.3');
    for (const p of ['--_hs-t', '--_hs-lo', '--_hs-hi']) expect(hw).toContain(`@property ${p} { syntax: '<number>'`);
  });
});

describe('nothing trails while it is moved by hand', () => {
  test('no transition on the fill, the tick or the thumb position', () => {
    for (const r of [...rules(studio, '.dial-fill'), ...rules(studio, '.dial-glow'), ...rules(studio, '.dial-tick')]) expect(r).not.toContain('transition');
    for (const r of rules(hw, '.hw-slider-fill')) expect(r).not.toContain('transition');
    for (const r of rules(hw, '.hw-slider-thumb')) expect(r).not.toMatch(/transition:[^;]*(left|bottom|clip-path)/);
  });
  test('the value eases only when nobody is moving it: never hovered, focused, dragged or streaming', () => {
    expect(studio).toContain('.dial { transition: --dial-t 100ms var(--ease); }');
    expect(studio).toContain('.dial:is(:hover, :focus, [data-dragging], [data-live]) { transition: none; }');
    expect(hw).toContain('.hw-slider:is(:hover, :focus-within, [data-live]), .hw-slider:has(.hw-slider-groove[data-dragging]) { transition: none; }');
  });
  test('and never with reduced motion', () => {
    expect(studio).toContain('@media (prefers-reduced-motion: reduce) { .dial, .dial::before { transition: none; } }');
    expect(studio).toContain('html:is([data-motion="reduce"], [data-calm="on"], [data-performance="on"]) :is(.dial, .dial::before) { transition: none; }');
    expect(hw).toContain('@media (prefers-reduced-motion: reduce) { .hw-slider, .hw-slider-thumb, .hw-slider-thumb::before { transition: none; } }');
  });
  test('no drop-shadow filter on a fill', () => {
    for (const r of [...rules(studio, '.dial-fill'), ...rules(studio, '.dial-glow'), ...rules(hw, '.hw-slider-fill')]) expect(r).not.toContain('filter');
    const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(bare(studio)).not.toContain('drop-shadow');
    expect(bare(hw)).not.toContain('drop-shadow');
  });
});

describe('steady: a control re-renders only when what it shows changes', () => {
  test('Knob, Dial, Slider and HardwareSlider skip a re-render when only their handlers are new', () => {
    for (const c of [ui.Knob, ui.Dial, ui.Slider, ui.HardwareSlider]) {
      expect((c.Body as unknown as { $$typeof: symbol }).$$typeof).toBe(Symbol.for('react.memo'));
    }
  });
  test('a wrapped control renders its body once and hands it stand-ins that call the latest handler', () => {
    let renders = 0;
    const seen: Array<(v: number) => void> = [];
    const Probe = ui.steady(({ value, onChange }: { value: number; onChange: (v: number) => void }) => { renders++; seen.push(onChange); return createElement('i', null, value); }, 'Probe');
    const calls: string[] = [];
    const Twice = () => {
      const a = createElement(Probe, { value: 1, onChange: () => calls.push('first') });
      return createElement('b', null, a);
    };
    renderToStaticMarkup(createElement(Twice));
    expect(renders).toBe(1);
    seen[0](3);
    expect(calls).toEqual(['first']);
    expect(Probe.displayName).toBe('Probe');
    expect(Probe.Body.displayName).toBe('ProbeBody');
  });
  test('the markup is the same as before the wrap', () => {
    const out = renderToStaticMarkup(<ui.Knob label="Zoom" value={1} min={0} max={2} display="1" onChange={noop} />);
    expect(out).toContain('role="slider"');
    expect(out).toContain('aria-valuetext="1"');
  });
});
