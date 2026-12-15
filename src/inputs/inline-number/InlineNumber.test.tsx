// InlineNumber: its pure maths (position, snap, keys, the typed-text reader) and its spinbutton markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('position and value', () => {
  test('linear runs straight from min to max and back', () => {
    expect(ui.inlinePosition(0, -18, 18)).toBe(0.5);
    expect(ui.inlineValue(0.25, -18, 18)).toBe(-9);
    expect(ui.inlinePosition(99, -18, 18)).toBe(1);
  });
  test('log gives every octave the same share, and round-trips', () => {
    const a = ui.inlinePosition(100, 20, 20000, 'log'), b = ui.inlinePosition(200, 20, 20000, 'log'), c = ui.inlinePosition(400, 20, 20000, 'log');
    expect(b - a).toBeCloseTo(c - b, 9);
    expect(ui.inlineValue(ui.inlinePosition(1234, 20, 20000, 'log'), 20, 20000, 'log')).toBeCloseTo(1234, 6);
    expect(ui.inlineValue(0.5, 20, 20000, 'log')).toBeCloseTo(Math.sqrt(20 * 20000), 6);
  });
  test('snap keeps to the step from min, inside the range', () => {
    expect(ui.inlineSnap(1.234, 0, 10, 0.1)).toBe(1.2);
    expect(ui.inlineSnap(11, 0, 10, 0.5)).toBe(10);
    expect(ui.inlineSnap(0.37, 0.1, 10, 0.25)).toBe(0.35);
  });
});

describe('keys', () => {
  test('linear: arrows step, Shift and PageUp/PageDown a tenth, Home and End the ends', () => {
    expect(ui.inlineKey('ArrowUp', false, 0, -18, 18, 0.5, 'linear')).toBe(0.5);
    expect(ui.inlineKey('ArrowLeft', true, 0, -18, 18, 0.5, 'linear')).toBe(-3.5);
    expect(ui.inlineKey('PageUp', false, 0, -18, 18, 0.5, 'linear')).toBe(3.5);
    expect(ui.inlineKey('Home', false, 3, -18, 18, 0.5, 'linear')).toBe(-18);
    expect(ui.inlineKey('End', false, 3, -18, 18, 0.5, 'linear')).toBe(18);
    expect(ui.inlineKey('a', false, 3, -18, 18, 0.5, 'linear')).toBeNull();
  });
  test('log: arrows move a hundredth of the range, Shift a tenth, never past the ends', () => {
    const up = ui.inlineKey('ArrowUp', false, 1000, 20, 20000, 1, 'log')!;
    expect(ui.inlinePosition(up, 20, 20000, 'log') - ui.inlinePosition(1000, 20, 20000, 'log')).toBeCloseTo(0.01, 3);
    const big = ui.inlineKey('ArrowUp', true, 1000, 20, 20000, 1, 'log')!;
    expect(big).toBeGreaterThan(up);
    expect(ui.inlineKey('ArrowUp', true, 19999, 20, 20000, 1, 'log')).toBe(20000);
  });
});

describe('typed text', () => {
  test('reads plain numbers, signs, comma decimals and k for thousands', () => {
    expect(ui.parseInlineNumber('1.2k')).toBe(1200);
    expect(ui.parseInlineNumber('1.2 kHz')).toBe(1200);
    expect(ui.parseInlineNumber('-3,5 dB')).toBe(-3.5);
    expect(ui.parseInlineNumber('+6')).toBe(6);
    expect(ui.parseInlineNumber('.5')).toBe(0.5);
  });
  test('gives null when there is no number', () => {
    expect(ui.parseInlineNumber('')).toBeNull();
    expect(ui.parseInlineNumber('loud')).toBeNull();
  });
});

describe('markup', () => {
  test('a spinbutton with its name, range, value and spoken text; the shown text is hidden from screen readers', () => {
    const out = html(<ui.InlineNumber label="Gain" value={3.5} min={-18} max={18} step={0.1} unit="dB" onChange={noop} />);
    expect(out).toContain('role="spinbutton"');
    expect(out).toContain('aria-label="Gain"');
    expect(out).toContain('aria-valuemin="-18"');
    expect(out).toContain('aria-valuemax="18"');
    expect(out).toContain('aria-valuenow="3.5"');
    expect(out).toContain('aria-valuetext="3.5 dB"');
    expect(out).toContain('<span class="inline-number-value" aria-hidden="true">3.5 dB</span>');
    expect(out).toContain('tabindex="0"');
  });
  test('format wins over unit, and a value out of range is held at the end', () => {
    const out = html(<ui.InlineNumber label="Frequency" value={50000} min={20} max={20000} unit="Hz" format={(v) => `${v / 1000} kHz`} onChange={noop} />);
    expect(out).toContain('aria-valuenow="20000"');
    expect(out).toContain('aria-valuetext="20 kHz"');
  });
  test('showLabel puts the name before the value; a reset is described only with a defaultValue', () => {
    const plain = html(<ui.InlineNumber label="Q" value={0.71} min={0.1} max={18} onChange={noop} />);
    expect(plain).not.toContain('inline-number-label');
    expect(plain).not.toContain('Delete resets it');
    const out = html(<ui.InlineNumber label="Q" value={0.71} min={0.1} max={18} defaultValue={0.71} showLabel onChange={noop} />);
    expect(out).toContain('<span class="inline-number-label" aria-hidden="true">Q</span>');
    expect(out).toContain('Delete resets it');
  });
  test('accessibleName names it when the label shown is short', () => {
    const out = html(<ui.InlineNumber label="Q" accessibleName="Band 2 Q" value={0.9} min={0.1} max={18} showLabel onChange={noop} />);
    expect(out).toContain('aria-label="Band 2 Q"');
    expect(out).toContain('<span class="inline-number-label" aria-hidden="true">Q</span>');
  });
  test('disabled leaves the tab order', () => {
    const out = html(<ui.InlineNumber label="Gain" value={0} min={-18} max={18} disabled onChange={noop} />);
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('data-disabled="true"');
  });
});
