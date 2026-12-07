// maia-ui tests for MidiStatusChip: the line per state, the channel words, button vs status line, the activity class.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('midiChipLabel', () => {
  test('says what is heard, or what to do next', () => {
    expect(ui.midiChipLabel({ state: 'on', device: 'Arturia KeyStep', channel: 1 })).toBe('MIDI: Arturia KeyStep · ch 1');
    expect(ui.midiChipLabel({ state: 'on', channel: 'omni' })).toBe('MIDI: all inputs · omni');
    expect(ui.midiChipLabel({ state: 'none' })).toBe('Connect a MIDI keyboard');
    expect(ui.midiChipLabel({ state: 'off' })).toBe('Turn on MIDI');
    expect(ui.midiChipLabel({ state: 'asking' })).toContain('Asking');
    expect(ui.midiChipLabel({ state: 'denied' })).toContain('blocked');
    expect(ui.midiChipLabel({ state: 'unsupported' })).toContain('No MIDI');
  });
  test('channel words: omni outside 1 to 16', () => {
    expect(ui.midiChannelLabel(undefined)).toBe('omni');
    expect(ui.midiChannelLabel(0)).toBe('omni');
    expect(ui.midiChannelLabel(17)).toBe('omni');
    expect(ui.midiChannelLabel(16)).toBe('ch 16');
  });
});

describe('MidiStatusChip', () => {
  test('with onClick it is a named button that opens a dialog', () => {
    const html = renderToStaticMarkup(<ui.MidiStatusChip state="off" onClick={() => {}} />);
    expect(html).toContain('<button');
    expect(html).toContain('aria-label="Turn on MIDI. MIDI settings"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('is-off');
  });
  test('without onClick it is a status line', () => {
    const html = renderToStaticMarkup(<ui.MidiStatusChip state="none" />);
    expect(html).not.toContain('<button');
    expect(html).toContain('role="status"');
  });
  test('the dot lights only while on and active', () => {
    expect(renderToStaticMarkup(<ui.MidiStatusChip state="on" device="KeyStep" channel={2} active />)).toContain('is-active');
    expect(renderToStaticMarkup(<ui.MidiStatusChip state="off" active />)).not.toContain('is-active');
    expect(renderToStaticMarkup(<ui.MidiStatusChip state="on" device="KeyStep" />)).not.toContain('is-active');
  });
  test('a label replaces the line', () => {
    expect(renderToStaticMarkup(<ui.MidiStatusChip state="on" label="MIDI: 2 inputs" />)).toContain('MIDI: 2 inputs');
  });
  test('styles are in the bundle, still under Reduce Motion, 44 px on touch', () => {
    const css = readFileSync(join(import.meta.dir, '../src/styles/midi-status.css'), 'utf8');
    expect(readFileSync(join(import.meta.dir, '../src/styles/index.css'), 'utf8')).toContain('midi-status.css');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('data-motion="reduce"');
    expect(css).toContain('min-height: 44px');
    expect(css).not.toMatch(/#fff\b|#ffffff|:\s*white\b/i);
  });
});
