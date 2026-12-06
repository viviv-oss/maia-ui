// SplitPane (new in maia-ui): the ratio maths, the keys, and the names a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SplitPane, clampRatio, splitKey } from '../src/components/SplitPane';

describe('SplitPane', () => {
  test('ratios stay inside the minimum', () => {
    expect(clampRatio(0.02)).toBe(0.15);
    expect(clampRatio(0.99, 0.2)).toBe(0.8);
    expect(clampRatio(Number.NaN)).toBe(0.5);
  });
  test('keys move along the split only', () => {
    expect(splitKey('ArrowRight', 0.5, 'row')).toBeCloseTo(0.55);
    expect(splitKey('ArrowDown', 0.5, 'row')).toBeNull();
    expect(splitKey('ArrowDown', 0.5, 'column', true)).toBeCloseTo(0.7);
    expect(splitKey('Home', 0.5, 'column')).toBe(0.15);
    expect(splitKey('Enter', 0.3, 'row')).toBe(0.5);
  });
  test('two named panes and a focusable separator', () => {
    const h = renderToStaticMarkup(<SplitPane label="Split" orientation="row" ratio={0.4} onRatio={() => {}} first={<p>a</p>} second={<p>b</p>} firstLabel="Session" secondLabel="Arrangement" />);
    expect(h).toContain('role="separator"');
    expect(h).toContain('aria-orientation="vertical"');
    expect(h).toContain('aria-valuenow="40"');
    expect(h).toContain('aria-label="Resize Session and Arrangement"');
    expect(h).toContain('data-pane="first"');
    expect(h).toContain('--split-a:40%');
  });
});
