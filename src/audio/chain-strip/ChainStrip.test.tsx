// ChainStrip: moving an item, where a dragged column lands, how the others make room, the reduction words, the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { ChainStrip, chainDropIndex, chainGrText, chainShift, chainMove } from './ChainStrip';

describe('chainMove', () => {
  test('moves one item, either way; clamps; the same list back when nothing moves', () => {
    expect(chainMove(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(chainMove(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
    expect(chainMove(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a']);
    expect(chainMove(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
    expect(chainMove([], 0, 1)).toEqual([]);
  });
});

describe('dragging', () => {
  const lefts = [0, 110, 220, 330], widths = [100, 100, 100, 100];
  test('a column lands once its middle passes a neighbour\'s', () => {
    expect(chainDropIndex(lefts, widths, 0, 40)).toBe(0);
    expect(chainDropIndex(lefts, widths, 0, 120)).toBe(1);
    expect(chainDropIndex(lefts, widths, 0, 240)).toBe(2);
    expect(chainDropIndex(lefts, widths, 0, 340)).toBe(3);
    expect(chainDropIndex(lefts, widths, 3, -120)).toBe(2);
    expect(chainDropIndex(lefts, widths, 3, -999)).toBe(0);
  });
  test('the ones between make room by the dragged column\'s step', () => {
    expect([0, 1, 2, 3].map((i) => chainShift(i, 0, 2, 110))).toEqual([0, -110, -110, 0]);
    expect([0, 1, 2, 3].map((i) => chainShift(i, 3, 1, 110))).toEqual([0, 110, 110, 0]);
    expect(chainShift(2, 1, 1, 110)).toBe(0);
  });
  test('reduction words: blank under 0.05 dB', () => {
    expect(chainGrText(0)).toBe('');
    expect(chainGrText(3.24)).toBe('-3.2');
    expect(chainGrText(Number.NaN)).toBe('');
  });
});

describe('markup', () => {
  test('columns in order, On switches, movable heads only when reorderable, Off marked', () => {
    const items = [
      { key: 'gate', name: 'Gate', on: false, onToggle: () => {} },
      { key: 'comp', name: 'Comp', on: true, reduction: 4, children: <i>knobs</i> },
    ];
    const html = renderToStaticMarkup(<ChainStrip items={items} onReorder={() => {}} label="Vocal Chain" />);
    expect(html).toContain('aria-label="Vocal Chain"');
    expect(html.indexOf('1: Gate')).toBeLessThan(html.indexOf('2: Comp'));
    expect(html).toContain('role="switch"');
    expect(html).toContain('data-off');
    expect(html).toContain('Alt+Left or Alt+Right to move');
    expect(html).toContain('-4.0');
    expect(html).toContain('<i>knobs</i>');
    const still = renderToStaticMarkup(<ChainStrip items={items} />);
    expect(still).not.toContain('Alt+Left');
  });
  test('exported from the package', () => {
    expect(ui.ChainStrip).toBe(ChainStrip);
    expect(ui.chainMove).toBe(chainMove);
  });
});
