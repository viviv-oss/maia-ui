// LevelMeter: the dBFS maths (levelDb, levelPosition), the meter role and its words, the hot state and the readout.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('levelDb', () => {
  test('full scale is 0 dBFS and half is about -6', () => {
    expect(ui.levelDb(1)).toBe(0);
    expect(ui.levelDb(0.5)).toBeCloseTo(-6.02, 2);
    expect(ui.levelDb(0.1)).toBeCloseTo(-20, 6);
  });

  test('silence, nonsense and anything under the floor sit at the floor; nothing goes over 0', () => {
    expect(ui.levelDb(0)).toBe(-60);
    expect(ui.levelDb(-1)).toBe(-60);
    expect(ui.levelDb(Number.NaN)).toBe(-60);
    expect(ui.levelDb(0.0001)).toBe(-60);
    expect(ui.levelDb(0.0001, -90)).toBeCloseTo(-80, 6);
    expect(ui.levelDb(4)).toBe(0);
  });
});

describe('levelPosition', () => {
  test('the floor is 0, 0 dBFS is 1, and it is linear in dB between', () => {
    expect(ui.levelPosition(-60)).toBe(0);
    expect(ui.levelPosition(0)).toBe(1);
    expect(ui.levelPosition(-30)).toBe(0.5);
    expect(ui.levelPosition(-24, -48)).toBe(0.5);
  });

  test('held between 0 and 1', () => {
    expect(ui.levelPosition(-100)).toBe(0);
    expect(ui.levelPosition(6)).toBe(1);
  });
});

describe('LevelMeter', () => {
  test('the track is a named meter in dBFS, from the floor to 0, with the level in words', () => {
    const out = html(<ui.LevelMeter label="Input" level={0.5} />);
    expect(out).toContain('class="level-meter-track" role="meter"');
    expect(out).toContain('aria-label="Input"');
    expect(out).toContain('aria-valuemin="-60"');
    expect(out).toContain('aria-valuemax="0"');
    expect(out).toContain('aria-valuenow="-6"');
    expect(out).toContain('aria-valuetext="-6 dB"');
    expect(out).toContain('transform:scaleX(0.89');
  });

  test('the peak is named too and drawn as a tick', () => {
    const out = html(<ui.LevelMeter label="Input" level={0.1} peak={1} />);
    expect(out).toContain('aria-valuetext="-20 dB, peak 0 dB"');
    expect(out).toContain('class="level-meter-peak" style="left:100%"');
  });

  test('silence reads "silent", shows −∞ and draws no peak tick', () => {
    const out = html(<ui.LevelMeter label="Input" level={0} peak={0} />);
    expect(out).toContain('aria-valuetext="silent, peak silent"');
    expect(out).toContain('aria-valuenow="-60"');
    expect(out).toContain('>−∞<');
    expect(out).not.toContain('level-meter-peak');
  });

  test('turns hot at the hot level, by the peak when there is one', () => {
    expect(html(<ui.LevelMeter label="I" level={0.5} />)).not.toContain('data-hot');
    expect(html(<ui.LevelMeter label="I" level={0.95} />)).toContain('data-hot=""');
    expect(html(<ui.LevelMeter label="I" level={0.1} peak={0.95} />)).toContain('data-hot=""');
    expect(html(<ui.LevelMeter label="I" level={0.5} hot={-12} />)).toContain('data-hot=""');
  });

  test('a custom floor sets the range; the readout is hidden from readers and can be left out', () => {
    const out = html(<ui.LevelMeter label="I" level={0.5} floor={-48} />);
    expect(out).toContain('aria-valuemin="-48"');
    expect(out).toContain('<span class="level-meter-value" aria-hidden="true">-6</span>');
    expect(html(<ui.LevelMeter label="I" level={0.5} showValue={false} />)).not.toContain('level-meter-value');
  });

  test('the bar holds still under Reduce Motion', () => {
    const css = readFileSync(join(import.meta.dir, 'level-meter.css'), 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.level-meter-fill \{ transition: none; \}/);
  });
});
