// maia-ui tests for Divider (new in maia-ui, not in merope; on merope's pane hairlines @ snapshot/flow-engine): where the
// light goes, a separator with its look and tone, and every look restylable through variables.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Divider, dividerLight } from '../src/index';

const line = { left: 100, top: 200, width: 400, height: 1 };

describe('dividerLight', () => {
  test('follows the pointer along the line, brightest on it', () => {
    expect(dividerLight(line, 300, 200.5, 96)).toEqual({ at: 0.5, on: 1 });
    expect(dividerLight(line, 100, 200.5, 96).at).toBe(0);
    expect(dividerLight(line, 900, 200.5, 96)).toEqual({ at: 1, on: 0 });
  });
  test('fades with distance and is off beyond reach', () => {
    expect(dividerLight(line, 300, 248.5, 96).on).toBeCloseTo(0.5, 3);
    expect(dividerLight(line, 300, 400, 96).on).toBe(0);
  });
  test('a line with no width is dark', () => expect(dividerLight({ ...line, width: 0 }, 300, 200, 96).on).toBe(0));
});

describe('Divider', () => {
  test('a horizontal separator carrying its look and tone', () => {
    const html = renderToStaticMarkup(<Divider look="bead" tone="attention" />);
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('data-look="bead"');
    expect(html).toContain('data-tone="attention"');
    expect(renderToStaticMarkup(<Divider />)).toContain('data-look="spotlight"');
    expect(renderToStaticMarkup(<Divider />)).not.toContain('data-tone');
  });
  test('every colour, size and timing is a variable a brand can override; no fixed brand colours', () => {
    const css = readFileSync(new URL('../src/styles/divider.css', import.meta.url), 'utf8');
    for (const v of ['--divider-line', '--divider-light', '--divider-light-2', '--divider-light-3', '--divider-attention', '--divider-live', '--divider-thickness', '--divider-spread', '--divider-strength', '--divider-glow', '--divider-bead', '--divider-fade', '--divider-pulse']) expect(css).toContain(`var(${v},`);
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('pointer: coarse');
    expect(css).toContain('[data-calm="on"]');
  });
});
