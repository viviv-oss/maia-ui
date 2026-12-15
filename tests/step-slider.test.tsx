// StepSlider is new in maia-ui (15 Dec 2026).
// StepSlider: the stop maths (index, keys, nearest stop, percent), the slider semantics in the markup, past and current
// dots, labels, the disabled state, and the reduced-motion and focus-ring rules in the stylesheet.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { StepSlider, stepSliderClamp, stepSliderIndex, stepSliderKey, stepSliderNearest, stepSliderNext, stepSliderPercent } from '../src/components/StepSlider';

const STEPS = [
  { value: 'off', label: 'Off' }, { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'max', label: 'Max' },
] as const;
type V = (typeof STEPS)[number]['value'];
const css = readFileSync(`${import.meta.dir}/../src/styles/step-slider.css`, 'utf8');
const html = (value: string, extra: Partial<Parameters<typeof StepSlider<V>>[0]> = {}) =>
  renderToStaticMarkup(<StepSlider label="Effort" steps={STEPS} value={value as V} onChange={() => {}} {...extra} />);
const attr = (h: string, name: string) => h.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const states = (h: string) => [...h.matchAll(/data-state="(\w+)"/g)].map((m) => m[1]);

/** Press keys from a starting stop, as a controlled host would: each change becomes the new value. */
const press = (start: V, keys: string[]) => keys.reduce<string>((v, k) => stepSliderNext(STEPS, v, k) ?? v, start);

describe('StepSlider maths', () => {
  test('index of a stop; an unknown value is the first stop', () => {
    expect(stepSliderIndex(STEPS, 'medium')).toBe(2);
    expect(stepSliderIndex(STEPS, 'nope')).toBe(0);
  });
  test('clamping holds the ends, and no stops is -1', () => {
    expect(stepSliderClamp(-3, 5)).toBe(0); expect(stepSliderClamp(9, 5)).toBe(4); expect(stepSliderClamp(0, 0)).toBe(-1);
  });
  test('arrows step, Home and End jump, PageUp and PageDown move a quarter, and the ends hold', () => {
    expect(press('low', ['ArrowRight'])).toBe('medium');
    expect(press('low', ['ArrowRight', 'ArrowUp'])).toBe('high');
    expect(press('low', ['End', 'ArrowRight'])).toBe('max');
    expect(press('high', ['ArrowLeft', 'ArrowDown'])).toBe('low');
    expect(press('high', ['Home', 'ArrowLeft'])).toBe('off');
    expect(stepSliderKey('PageUp', 0, 5)).toBe(1); expect(stepSliderKey('PageUp', 0, 12)).toBe(3); expect(stepSliderKey('PageDown', 1, 12)).toBe(0);
  });
  test('no change is reported when the stop would not move', () => {
    expect(stepSliderNext(STEPS, 'max', 'End')).toBeNull();
    expect(stepSliderNext(STEPS, 'max', 'ArrowRight')).toBeNull();
    expect(stepSliderNext(STEPS, 'off', 'Home')).toBeNull();
    expect(stepSliderNext([], 'x', 'ArrowRight')).toBeNull();
  });
  test('other keys are left alone (not slider keys)', () => {
    for (const k of ['a', 'Enter', ' ', 'Tab', 'Escape']) { expect(stepSliderKey(k, 1, 5)).toBeNull(); expect(stepSliderNext(STEPS, 'low', k)).toBeNull(); }
  });
  test('a press or drag lands on the nearest stop, clamped', () => {
    expect(stepSliderNearest(0, 5)).toBe(0); expect(stepSliderNearest(0.6, 5)).toBe(2); expect(stepSliderNearest(0.7, 5)).toBe(3);
    expect(stepSliderNearest(1.4, 5)).toBe(4); expect(stepSliderNearest(-1, 5)).toBe(0); expect(stepSliderNearest(Number.NaN, 5)).toBe(0);
    expect(stepSliderNearest(0.9, 1)).toBe(0); expect(stepSliderNearest(0.5, 0)).toBe(-1);
  });
  test('stops spread evenly along the track; one stop sits at the start', () => {
    expect(stepSliderPercent(0, 5)).toBe(0); expect(stepSliderPercent(2, 5)).toBe(50); expect(stepSliderPercent(4, 5)).toBe(100);
    expect(stepSliderPercent(0, 1)).toBe(0); expect(stepSliderPercent(9, 3)).toBe(100);
  });
});

describe('StepSlider markup', () => {
  test('one labelled, focusable slider: index as valuenow, the stop name as valuetext', () => {
    const h = html('medium');
    expect(h.match(/role="slider"/g)?.length).toBe(1);
    expect(attr(h, 'aria-label')).toBe('Effort');
    expect(attr(h, 'tabindex')).toBe('0');
    expect(attr(h, 'aria-valuemin')).toBe('0'); expect(attr(h, 'aria-valuemax')).toBe('4');
    expect(attr(h, 'aria-valuenow')).toBe('2'); expect(attr(h, 'aria-valuetext')).toBe('Medium');
  });
  test('marks past, current and ahead dots, and fills the track to the current one', () => {
    const h = html('medium');
    expect(states(h)).toEqual(['past', 'past', 'current', 'ahead', 'ahead']);
    expect(h).toContain('--step-pct:50%');
    expect(h).toContain('data-step="high"');
  });
  test('an unknown value shows the first stop', () => {
    const h = html('nope');
    expect(attr(h, 'aria-valuetext')).toBe('Off'); expect(attr(h, 'aria-valuenow')).toBe('0');
    expect(states(h)[0]).toBe('current');
  });
  test('the label row shows the name and the current stop, hidden from screen readers (the slider says both)', () => {
    const h = html('high');
    expect(h).toContain('<span class="slider-head" aria-hidden="true"><span class="slider-label">Effort</span><span class="slider-value">High</span></span>');
    const bare = html('high', { hideLabel: true });
    expect(bare).not.toContain('slider-head'); expect(bare).toContain('class="step-slider bare"'); expect(attr(bare, 'aria-label')).toBe('Effort');
  });
  test('showLabels renders each stop name, the current one marked; the track and labels are hidden from screen readers', () => {
    const h = html('low', { showLabels: true });
    expect(h).toContain('class="step-slider-labels" aria-hidden="true"');
    for (const s of STEPS) expect(h).toContain(`>${s.label}</span>`);
    expect(h).toMatch(/<span data-current="true"[^>]*>Low<\/span>/);
    expect(h).toContain('class="step-slider-track" style="--step-pct:25%" aria-hidden="true"');
    expect(html('low')).not.toContain('step-slider-labels');
  });
  test('disabled: out of the tab order and aria-disabled', () => {
    const h = html('low', { disabled: true });
    expect(attr(h, 'aria-disabled')).toBe('true'); expect(attr(h, 'tabindex')).toBe('-1'); expect(h).toContain('data-disabled="true"');
    expect(css).toMatch(/\.step-slider\[data-disabled\] \{[^}]*pointer-events: none/);
  });
  test('no stops: still a named slider, at 0 of 0', () => {
    const h = renderToStaticMarkup(<StepSlider label="Empty" steps={[]} value="" onChange={() => {}} />);
    expect(attr(h, 'aria-valuemax')).toBe('0'); expect(attr(h, 'aria-valuenow')).toBe('0'); expect(h).not.toContain('data-state');
  });
});

describe('StepSlider styles', () => {
  test('focus draws the holo spectrum ring on the thumb, from maia tokens', () => {
    expect(css).toContain('linear-gradient(135deg, var(--accent, #8fb3ff), var(--accent-2, #c79bff))');
    expect(css).toContain('.step-slider:focus-visible .step-slider-dot[data-state="current"]::after { opacity: 1; }');
  });
  test('reduced motion, Calm and Performance mode turn the motion off', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('html:is([data-motion="reduce"], [data-calm="on"], [data-performance="on"])');
  });
  test('forced colours get system colours and a visible focus outline', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('.step-slider:focus-visible { outline: 2px solid Highlight;');
  });
});
