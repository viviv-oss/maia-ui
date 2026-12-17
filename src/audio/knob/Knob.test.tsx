// Knob: its slider contract (name, range, value text, hint), the two looks and layouts, disabled, and knobHint.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const knob = (extra: Partial<ui.KnobProps> = {}) =>
  html(<ui.Knob label="Cutoff" value={25} min={0} max={100} display="25 %" onChange={noop} {...extra} />);

describe('knobHint', () => {
  test('names the press and the reset, or nothing at all', () => {
    expect(ui.knobHint()).toBeUndefined();
    expect(ui.knobHint(noop)).toBe('Press Return for the next option.');
    expect(ui.knobHint(undefined, 0)).toBe('Delete resets it.');
    expect(ui.knobHint(noop, 50)).toBe('Press Return for the next option. Delete resets it.');
  });
});

describe('knobValueChars', () => {
  test('keeps room for 6 characters, or the widest value shown so far, and never shrinks', () => {
    expect(ui.knobValueChars('99 %')).toBe(6);
    expect(ui.knobValueChars('+20.7 dB')).toBe(8);
    expect(ui.knobValueChars('0 %', 8)).toBe(8);
  });
});

describe('Knob', () => {
  test('beside, the value keeps its width, so 100 doesn\'t push its neighbours (stacked knobs are a fixed width)', () => {
    expect(knob({ layout: 'beside', display: '99 %' })).toContain('<span class="knob-value" style="min-width:6ch">99 %</span>');
    expect(knob({ layout: 'beside', display: '100.0 %' })).toContain('style="min-width:7ch"');
    expect(knob()).toContain('<span class="knob-value">25 %</span>');
  });

  test('is a focusable slider named by its label, with its range and the value in words', () => {
    const out = knob();
    expect(out).toContain('role="slider"');
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('aria-label="Cutoff"');
    expect(out).toContain('aria-valuemin="0"');
    expect(out).toContain('aria-valuemax="100"');
    expect(out).toContain('aria-valuenow="25"');
    expect(out).toContain('aria-valuetext="25 %"');
    expect(out).not.toContain('aria-description');
  });

  test('tells a screen reader about the press and the reset when it has them', () => {
    expect(knob({ onClick: noop, defaultValue: 50 })).toContain('aria-description="Press Return for the next option. Delete resets it."');
  });

  test('the visible name and value are hidden from screen readers, which hear the slider instead', () => {
    const out = knob();
    expect(out).toMatch(/<span class="knob-text" aria-hidden="true"><span class="knob-label">Cutoff<\/span><span class="knob-value">25 %<\/span>/);
  });

  test('defaults: stacked layout and the line look, drawn as a small svg', () => {
    const out = knob();
    expect(out).toContain('data-layout="stacked"');
    expect(out).toContain('data-look="line"');
    expect(out).toContain('class="knob-dial"');
    expect(out).toContain('class="knob-track"');
    expect(out).toContain('class="knob-fill"');
    expect(out).toContain('class="knob-pointer"');
  });

  test('at its minimum the line look draws no fill', () => {
    const out = html(<ui.Knob label="Mix" value={0} min={0} max={1} display="0" onChange={noop} />);
    expect(out).toContain('class="knob-track"');
    expect(out).not.toContain('class="knob-fill"');
  });

  test('look="hardware" is the Dial at the given size (44 by default); layout="beside" puts the text to its right', () => {
    const hw = knob({ look: 'hardware' });
    expect(hw).toContain('class="knob-dial dial"');
    expect(hw).toContain('data-look="hardware"');
    expect(hw).toContain('width:44px');
    expect(hw).toContain('class="dial-face"');
    expect(hw).toContain('class="dial-tick" aria-hidden="true"');
    expect(knob({ look: 'hardware', size: 60 })).toContain('width:60px');
    expect(knob({ layout: 'beside' })).toContain('data-layout="beside"');
  });

  test('disabled leaves the tab order and says so', () => {
    const out = knob({ disabled: true });
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('data-disabled="true"');
    expect(knob()).not.toContain('aria-disabled');
  });
});
