// maia-ui tests for MiniTransport and VolumePopover: the words, the volume keys, the markup (named group, named
// buttons, a closed panel), corners and the stylesheet (Reduce Motion, 44 px on touch).
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('volumeWords', () => {
  test('muted at zero, else a whole percentage', () => {
    expect(ui.volumeWords(0)).toBe('Muted');
    expect(ui.volumeWords(-1)).toBe('Muted');
    expect(ui.volumeWords(0.805)).toBe('81%');
    expect(ui.volumeWords(2)).toBe('100%');
  });
});

describe('volumeKey', () => {
  test('arrows step, Shift and PageUp/Down a tenth, Home mutes, End is full', () => {
    expect(ui.volumeKey('ArrowUp', false, 0.5)).toBe(0.55);
    expect(ui.volumeKey('ArrowRight', false, 0.5)).toBe(0.55);
    expect(ui.volumeKey('ArrowDown', false, 0.5)).toBe(0.45);
    expect(ui.volumeKey('ArrowLeft', true, 0.5)).toBe(0.4);
    expect(ui.volumeKey('PageUp', false, 0.5)).toBe(0.6);
    expect(ui.volumeKey('Home', false, 0.5)).toBe(0);
    expect(ui.volumeKey('End', false, 0.5)).toBe(1);
  });
  test('kept inside 0..1, other keys ignored', () => {
    expect(ui.volumeKey('ArrowUp', false, 0.98)).toBe(1);
    expect(ui.volumeKey('ArrowDown', false, 0.02)).toBe(0);
    expect(ui.volumeKey(' ', false, 0.5)).toBeNull();
    expect(ui.volumeKey('Enter', false, 0.5)).toBeNull();
  });
});

describe('VolumePopover', () => {
  test('a named button that says the volume and the keys; the panel starts closed', () => {
    const html = renderToStaticMarkup(<ui.VolumePopover value={0.8} onChange={() => {}} />);
    expect(html).toContain('aria-label="Volume: 80%. Arrow keys change it."');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('hidden=""');
    expect(html).toContain('role="group"');
    expect(html).toContain('opens-up');
  });
  test('muted shows the slash', () => {
    expect(renderToStaticMarkup(<ui.VolumePopover value={0} onChange={() => {}} />)).toContain('volume-pop-mute is-on');
  });
});

describe('MiniTransport', () => {
  test('a named group with play/pause and the volume', () => {
    const html = renderToStaticMarkup(<ui.MiniTransport playing onPlay={() => {}} volume={0.5} onVolume={() => {}} />);
    expect(html).toContain('role="group" aria-label="Playback"');
    expect(html).toContain('aria-label="Pause"');
    expect(html).toContain('Volume: 50%');
  });
  test('a corner pins it; top corners open the slider downwards', () => {
    const top = renderToStaticMarkup(<ui.MiniTransport playing={false} onPlay={() => {}} volume={0.5} onVolume={() => {}} corner="top-right" />);
    expect(top).toContain('is-fixed at-top-right');
    expect(top).toContain('opens-down');
    expect(top).toContain('aria-label="Play"');
    const bottom = renderToStaticMarkup(<ui.MiniTransport playing={false} onPlay={() => {}} volume={0.5} onVolume={() => {}} corner="bottom-left" />);
    expect(bottom).toContain('opens-up');
  });
  test('children come after the volume', () => {
    const html = renderToStaticMarkup(<ui.MiniTransport playing={false} onPlay={() => {}} volume={0.5} onVolume={() => {}}><button type="button">Show</button></ui.MiniTransport>);
    expect(html.indexOf('Show')).toBeGreaterThan(html.indexOf('volume-pop'));
  });
  test('styles are in the bundle, still under Reduce Motion, 44 px on touch', () => {
    const css = readFileSync(join(import.meta.dir, '../src/styles/mini-transport.css'), 'utf8');
    expect(readFileSync(join(import.meta.dir, '../src/styles/index.css'), 'utf8')).toContain('mini-transport.css');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('data-motion="reduce"');
    expect(css).toMatch(/pointer: coarse[\s\S]*44px/);
  });
});
