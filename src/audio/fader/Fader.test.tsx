// Fader: a vertical slider contract (name, range, value text), the fill and cap positions, disabled, and calm motion.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('Fader', () => {
  test('is a focusable vertical slider named by its label, with its range and the value in words', () => {
    const out = html(<ui.Fader label="Bus A" value={-6} min={-60} max={6} display="-6 dB" onChange={noop} />);
    expect(out).toContain('role="slider"');
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('aria-label="Bus A"');
    expect(out).toContain('aria-valuemin="-60"');
    expect(out).toContain('aria-valuemax="6"');
    expect(out).toContain('aria-valuenow="-6"');
    expect(out).toContain('aria-valuetext="-6 dB"');
  });

  test('shows the value above the track and the name below it', () => {
    const out = html(<ui.Fader label="Bus A" value={0.5} min={0} max={1} display="50%" onChange={noop} />);
    expect(out).toMatch(/<span class="fader-value">50%<\/span><div class="fader-track"[\s\S]*<span class="fader-label">Bus A<\/span>/);
  });

  test('the fill and the cap sit at the value', () => {
    const out = html(<ui.Fader label="F" value={0.25} min={0} max={1} display="0.25" onChange={noop} />);
    expect(out).toContain('class="fader-fill" style="height:25%"');
    expect(out).toContain('class="fader-cap" style="bottom:25%"');
    const top = html(<ui.Fader label="F" value={10} min={-10} max={10} display="10" onChange={noop} />);
    expect(top).toContain('height:100%');
  });

  test('disabled leaves the tab order and says so', () => {
    const out = html(<ui.Fader label="F" value={0.5} min={0} max={1} display="0.5" onChange={noop} disabled />);
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('class="fader" data-disabled="true"');
  });

  test('the cap stops easing under Reduce Motion, and hover changes colour only', () => {
    const css = readFileSync(join(import.meta.dir, 'fader.css'), 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.fader-cap \{ transition: none; \}/);
    expect(css).toContain('transition: border-color 0.12s ease, background 0.12s ease;');
  });
});
