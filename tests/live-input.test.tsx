// maia-ui tests for LiveInputBadge: the summary line, the private (red) light, Stop per input, the idle state.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const MIC: ui.LiveInput = { id: 'mic', kind: 'mic', label: 'Microphone' };
const TAB: ui.LiveInput = { id: 'tab', kind: 'tab', label: 'Tab audio' };
const BUS: ui.LiveInput = { id: 'bus', kind: 'bus', label: 'Master bus' };

describe('liveInputSummary', () => {
  test('names every live input in plain words', () => {
    expect(ui.liveInputSummary([])).toBe('Nothing live');
    expect(ui.liveInputSummary([MIC])).toBe('Live: Microphone');
    expect(ui.liveInputSummary([MIC, TAB])).toBe('Live: Microphone and Tab audio');
    expect(ui.liveInputSummary([MIC, TAB, BUS])).toBe('Live: Microphone, Tab audio and Master bus');
  });
  test('only the outside world is private', () => {
    expect(ui.liveIsPrivate([BUS])).toBe(false);
    expect(ui.liveIsPrivate([BUS, MIC])).toBe(true);
    for (const k of ['mic', 'line', 'tab', 'system'] as const) expect(ui.liveIsPrivate([{ id: k, kind: k, label: k }])).toBe(true);
  });
});

describe('LiveInputBadge', () => {
  test('is a polite live region, empty when nothing is live and no idle line', () => {
    const html = renderToStaticMarkup(<ui.LiveInputBadge inputs={[]} />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain('live-input-dot');
  });
  test('shows the idle line when given', () => {
    expect(renderToStaticMarkup(<ui.LiveInputBadge inputs={[]} idle="Nothing is listening" />)).toContain('Nothing is listening');
  });
  test('a mic is red (private), says where the sound goes and has a named Stop', () => {
    const html = renderToStaticMarkup(<ui.LiveInputBadge inputs={[MIC]} onStop={() => {}} />);
    expect(html).toContain('is-private');
    expect(html).toContain('Live: Microphone');
    expect(html).toContain('Nothing leaves this device');
    expect(html).toContain('aria-label="Stop Microphone"');
  });
  test('one Stop per input; none without onStop', () => {
    const two = renderToStaticMarkup(<ui.LiveInputBadge inputs={[MIC, TAB]} onStop={() => {}} />);
    expect(two.match(/live-input-stop/g)?.length).toBe(2);
    expect(renderToStaticMarkup(<ui.LiveInputBadge inputs={[MIC]} />)).not.toContain('live-input-stop');
  });
  test('a bus alone is live but not red', () => {
    const html = renderToStaticMarkup(<ui.LiveInputBadge inputs={[BUS]} />);
    expect(html).toContain('is-on');
    expect(html).not.toContain('is-private');
  });
  test('the pulse stops under Reduce Motion, and Stop is 44 px on touch', () => {
    const css = readFileSync(join(import.meta.dir, '../src/styles/live-input.css'), 'utf8');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('html[data-motion="reduce"] .live-input.is-private .live-input-dot { animation: none; }');
    expect(css).toMatch(/pointer: coarse\) \{ \.live-input-stop \{ min-height: 44px; \}/);
  });
});
