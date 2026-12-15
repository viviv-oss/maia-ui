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
    expect(ui.transportWords('stopped', 2)).toBe('Paused · 2 held');
    expect(ui.transportWords('stopped', 0)).toBe('Paused');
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
    expect(html).toContain('Pause all. 3 playing. Hold for Panic.');
    expect(html).not.toContain('master-transport-panic');
  });
  test('stopped: says what is held and shows Panic', () => {
    const html = renderToStaticMarkup(<ui.TransportButton state="stopped" count={2} onToggle={noop} onPanic={noop} />);
    expect(html).toContain('Play again. Paused · 2 held.');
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

describe('Stop and mute', () => {
  test('the Stop button shows with onStop, never while idle', () => {
    expect(renderToStaticMarkup(<ui.TransportButton state="playing" count={1} onToggle={noop} onStop={noop} onPanic={noop} />)).toContain('master-transport-stop');
    expect(renderToStaticMarkup(<ui.TransportButton state="playing" count={1} onToggle={noop} onPanic={noop} />)).not.toContain('master-transport-stop');
    expect(renderToStaticMarkup(<ui.TransportButton state="idle" count={0} onToggle={noop} onStop={noop} onPanic={noop} />)).not.toContain('master-transport-stop');
  });
  test('the volume popover grows a Mute switch and says Muted', () => {
    const html = renderToStaticMarkup(<ui.VolumePopover value={0.8} onChange={noop} muted onMute={noop} />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Unmute');
    expect(html).toContain('volume-pop-mute is-on');
    expect(renderToStaticMarkup(<ui.VolumePopover value={0.8} onChange={noop} />)).not.toContain('volume-pop-mute-switch');
  });
});

describe('SoundLocator', () => {
  const rows = [{ id: 'a', name: 'Deep and dubby', kind: 'radio station', where: 'Radio pop' }, { id: 'b', name: 'wubuw', kind: 'engine', muted: true, soloed: false }];
  test('words', () => {
    expect(ui.locateWords(0)).toBe('Nothing sounding');
    expect(ui.locateWords(3)).toBe('3 sounding');
  });
  test('each row names the source, its kind and where, with the four actions named for it', () => {
    const html = renderToStaticMarkup(<ui.SoundLocator rows={rows} getLevel={() => 0} onJump={noop} onSolo={noop} onMute={noop} onStop={noop} />);
    expect(html).toContain('Deep and dubby');
    expect(html).toContain('radio station · Radio pop');
    for (const a of ['Go to Deep and dubby', 'Solo Deep and dubby', 'Mute wubuw', 'Stop wubuw']) expect(html).toContain(`aria-label="${a}"`);
    expect(html).toContain('is-muted');
  });
  test('empty says so; actions not given are not drawn', () => {
    expect(renderToStaticMarkup(<ui.SoundLocator rows={[]} getLevel={() => 0} />)).toContain('Nothing is making sound.');
    expect(renderToStaticMarkup(<ui.SoundLocator rows={rows} getLevel={() => 0} onStop={noop} />)).not.toContain('Solo ');
  });
  test('the popover button carries the count and the panel starts closed', () => {
    const html = renderToStaticMarkup(<ui.SoundLocatePopover count={2} rows={rows} getLevel={() => 0} />);
    expect(html).toContain('aria-label="Locate sound: 2 sounding"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('hidden=""');
  });
});

describe('placePanel', () => {
  const a = { left: 100, right: 130, top: 40, bottom: 70 };
  test('opens below the anchor with a gap', () => {
    expect(ui.placePanel(a, 360, 200, 1280, 800)).toEqual({ left: 100, top: 78 });
  });
  test('flips above when there is no room below, and stays inside the viewport', () => {
    expect(ui.placePanel({ left: 1200, right: 1230, top: 700, bottom: 730 }, 360, 200, 1280, 800)).toEqual({ left: 912, top: 492 });
  });
  test('never leaves the top-left margin', () => {
    expect(ui.placePanel({ left: -50, right: -20, top: 0, bottom: 4 }, 100, 100, 400, 300)).toEqual({ left: 8, top: 12 });
  });
});

describe('placePanelFit', () => {
  test('a panel that fits opens as placePanel would', () => {
    const a = { left: 100, right: 130, top: 40, bottom: 70 };
    expect(ui.placePanelFit(a, 200, 200, 1280, 800)).toEqual(ui.placePanel(a, 200, 200, 1280, 800));
  });
  test('too tall for either side: the roomier side, shrunk to the room (a select low in a bottom dock opens up)', () => {
    // anchor near the bottom of a 600 px screen: 492 px above, 64 below
    expect(ui.placePanelFit({ left: 20, right: 140, top: 508, bottom: 528 }, 200, 900, 400, 600)).toEqual({ left: 20, top: 8, maxHeight: 492 });
    // near the top: below wins
    expect(ui.placePanelFit({ left: 20, right: 140, top: 40, bottom: 60 }, 200, 900, 400, 600)).toEqual({ left: 20, top: 68, maxHeight: 524 });
  });
  test('shifts left to stay on a narrow screen', () => {
    expect(ui.placePanelFit({ left: 300, right: 380, top: 500, bottom: 520 }, 200, 900, 390, 844).left).toBe(182);
  });
});

describe('Select', () => {
  const html = renderToStaticMarkup(<ui.Select label="Palette" value="b" options={[{ value: 'a', label: 'Winter pine' }, { value: 'b', label: 'Gingerbread' }]} onChange={() => {}} />);
  test("is maia-ui's own pill, never a native select", () => {
    expect(html).not.toContain('<select');
    expect(html).toContain('class="select-trigger"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('<span class="select-value">Gingerbread</span>');
  });
  test('named by its label (visible or not)', () => {
    expect(html).toMatch(/<label id="([^"]+)-label" for="\1">Palette<\/label>/);
    expect(html).toMatch(/aria-labelledby="[^"]+-label [^"]+"/);
  });
});

describe('MiniTransport volumeControl="dial"', () => {
  test('the volume is a Dial on the bar, with no popover', () => {
    const html = renderToStaticMarkup(<ui.MiniTransport playing={false} onPlay={() => {}} volume={0.25} onVolume={() => {}} volumeControl="dial" />);
    expect(html).toContain('class="mini-transport-dial"');
    expect(html).toContain('data-look="hardware"');
    expect(html).toContain('25%');
    expect(html).not.toContain('volume-pop');
  });
});
