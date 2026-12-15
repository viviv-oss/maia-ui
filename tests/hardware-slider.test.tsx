// maia-ui tests for HardwareSlider (Slider look="hardware"): the value maths, the slider's words, and that every part
// is a token with the Dial's as its fallback.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const noop = () => {};
const css = readFileSync(join(import.meta.dir, '../src/styles/hardware-slider.css'), 'utf8');

describe('value maths', () => {
  test('snapToStep keeps to the grid and the ends', () => {
    expect(ui.snapToStep(0.333, 0, 1, 0.1)).toBe(0.3);
    expect(ui.snapToStep(7.6, 0, 10, 1)).toBe(8);
    expect(ui.snapToStep(-4, 0, 10, 1)).toBe(0);
    expect(ui.snapToStep(12, 0, 10, 1)).toBe(10);
    expect(ui.snapToStep(5, 2, 12, 5)).toBe(7); // the grid starts at min
  });
  test('sliderValueAt maps a point along it to a value', () => {
    expect(ui.sliderValueAt(0, 200, 0, 100, 1)).toBe(0);
    expect(ui.sliderValueAt(100, 200, 0, 100, 1)).toBe(50);
    expect(ui.sliderValueAt(250, 200, 0, 100, 1)).toBe(100);
    expect(ui.sliderValueAt(-5, 200, -1, 1, 0.5)).toBe(-1);
    expect(ui.sliderValueAt(150, 200, -1, 1, 0.5)).toBe(0.5);
    expect(ui.sliderValueAt(10, 0, 0, 1, 0.1)).toBe(1); // no size: no divide by zero
  });
});

describe('markup', () => {
  test('a named slider with its value, range and reset hint', () => {
    const out = renderToStaticMarkup(<ui.HardwareSlider label="Cutoff" value={40} min={0} max={100} step={1} display="40%" defaultValue={50} onChange={noop} />);
    expect(out).toContain('role="slider"');
    expect(out).toContain('aria-label="Cutoff"');
    expect(out).toContain('aria-valuenow="40"');
    expect(out).toContain('aria-valuetext="40%"');
    expect(out).toContain('aria-description="Delete resets it."');
    expect(out).toContain('--_hs-t:0.4');
    expect(out).toContain('hw-slider-thumb');
  });
  test('Slider look="hardware" draws it; the default stays the native range', () => {
    const hw = renderToStaticMarkup(<ui.Slider look="hardware" label="Mix" value={0.5} min={0} max={1} onChange={noop} />);
    expect(hw).toContain('hw-slider');
    expect(hw).not.toContain('type="range"');
    const line = renderToStaticMarkup(<ui.Slider label="Mix" value={0.5} min={0} max={1} onChange={noop} />);
    expect(line).toContain('type="range"');
  });
  test('a value outside the range is drawn at its end; origin fills from the middle', () => {
    const out = renderToStaticMarkup(<ui.HardwareSlider label="Pan" value={-2} min={-1} max={1} origin={0} onChange={noop} />);
    expect(out).toContain('aria-valuenow="-1"');
    expect(out).toContain('--_hs-lo:0');
    expect(out).toContain('--_hs-hi:0.5');
  });
  test('vertical, bare and disabled', () => {
    const out = renderToStaticMarkup(<ui.HardwareSlider label="Level" value={1} min={0} max={2} orientation="vertical" hideLabel disabled onChange={noop} />);
    expect(out).toContain('hw-slider vertical bare');
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('tabindex="-1"');
    expect(out).not.toContain('slider-head');
  });
});

describe('tokens', () => {
  test('each part reads its own token, then the Dial\'s, then the accent', () => {
    for (const t of ['--slider-fill-1', '--slider-fill-2', '--slider-fill-3', '--slider-tip', '--slider-tip-glow', '--slider-ring', '--slider-thumb', '--slider-height']) expect(css).toContain(t);
    for (const t of ['--dial-arc-1', '--dial-arc-3', '--dial-tip', '--dial-tip-glow', '--dial-ring', '--accent']) expect(css).toContain(t);
    expect(css).toContain('prefers-reduced-motion');
  });
});
