// maia-ui tests for TransportButton: the words, the meter mapping, the markup per state, the stylesheet.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const noop = () => {};
describe('transportWords', () => {
  test('counts, held sources and silence', () => {
    expect(ui.transportWords('playing', 1)).toBe('1 playing');
    expect(ui.transportWords('playing', 3)).toBe('3 playing');
    expect(ui.transportWords('stopped', 2)).toBe('Stopped · 2 held');
    expect(ui.transportWords('stopped', 0)).toBe('Stopped');
    expect(ui.transportWords('idle', 0)).toBe('Silent');
  });
});

describe('transportMeter', () => {
  test('-60 dB is empty, 0 dB full, nonsense is empty', () => {
    expect(ui.transportMeter(0)).toBe(0);
    expect(ui.transportMeter(-1)).toBe(0);
    expect(ui.transportMeter(NaN)).toBe(0);
    expect(ui.transportMeter(1)).toBe(1);
    expect(ui.transportMeter(5)).toBe(1);
    expect(ui.transportMeter(0.001)).toBe(0);
    expect(ui.transportMeter(0.1)).toBeCloseTo(2 / 3, 5);
  });
});

describe('TransportButton', () => {
  test('playing: a named group, the stop action, no Panic button', () => {
    const html = renderToStaticMarkup(<ui.TransportButton state="playing" count={3} onToggle={noop} onPanic={noop} />);
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Master transport"');
    expect(html).toContain('Stop all. 3 playing. Hold for Panic.');
    expect(html).not.toContain('master-transport-panic');
  });
  test('stopped: says what is held and shows Panic', () => {
    const html = renderToStaticMarkup(<ui.TransportButton state="stopped" count={2} onToggle={noop} onPanic={noop} />);
    expect(html).toContain('Start again. Stopped · 2 held.');
    expect(html).toContain('master-transport-panic');
    expect(html).toContain('is-stopped');
  });
  test('idle is dim and says so; compact keeps only the count', () => {
    const idle = renderToStaticMarkup(<ui.TransportButton state="idle" count={0} onToggle={noop} onPanic={noop} />);
    expect(idle).toContain('aria-disabled="true"');
    expect(idle).toContain('Silent');
    const c = renderToStaticMarkup(<ui.TransportButton state="playing" count={4} compact onToggle={noop} onPanic={noop} />);
    expect(c).toContain('<span class="master-transport-words" aria-live="polite">4</span>');
  });
  test('the tooltip is passed through', () => {
    expect(renderToStaticMarkup(<ui.TransportButton state="playing" count={1} title="Local only" onToggle={noop} onPanic={noop} />)).toContain('title="Local only"');
  });
});

describe('transport-button.css', () => {
  const css = readFileSync(join(import.meta.dir, '../src/styles/transport-button.css'), 'utf8');
  test('44 px on touch, imported by the index', () => {
    expect(css).toContain('(pointer: coarse)');
    expect(css).toContain('min-height: 44px');
    expect(readFileSync(join(import.meta.dir, '../src/styles/index.css'), 'utf8')).toContain('transport-button.css');
  });
});
