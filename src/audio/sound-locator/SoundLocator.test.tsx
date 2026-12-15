// SoundLocator and SoundLocatePopover: pressed states, row classes and ids, the group name, footer, and the popover's wiring.
// (Words, row names and the closed popover are in src/audio/transport-button/TransportButton.test.tsx.)
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const rows: ui.LocatorRow[] = [
  { id: 'r1', name: 'Night radio', kind: 'radio station' },
  { id: 'r2', name: 'pipip', kind: 'engine', where: 'Tracker', soloed: true },
  { id: 'r3', name: 'Loop', kind: 'demo loop', muted: true, noMeter: true },
];

describe('SoundLocator', () => {
  test('a group named "Locate sound" by default, or by label', () => {
    expect(html(<ui.SoundLocator rows={rows} getLevel={() => 0} />)).toContain('role="group" aria-label="Locate sound"');
    expect(html(<ui.SoundLocator rows={rows} getLevel={() => 0} label="Sounding now" />)).toContain('aria-label="Sounding now"');
  });

  test('each row carries its id for the level reader, and its muted or soloed class', () => {
    const out = html(<ui.SoundLocator rows={rows} getLevel={() => 0} />);
    expect(out).toContain('data-row="r1" class="sound-locator-row"');
    expect(out).toContain('data-row="r2" class="sound-locator-row is-soloed"');
    expect(out).toContain('data-row="r3" class="sound-locator-row is-muted"');
    expect(out).toContain('engine · Tracker');
    expect(out).toContain('>radio station<'); // no "where": no separator
  });

  test('Solo and Mute are toggle buttons carrying the row state; Go and Stop are not', () => {
    const out = html(<ui.SoundLocator rows={rows} getLevel={() => 0} onJump={noop} onSolo={noop} onMute={noop} onStop={noop} />);
    expect(out).toContain('aria-label="Solo pipip" aria-pressed="true"');
    expect(out).toContain('aria-label="Solo Night radio" aria-pressed="false"');
    expect(out).toContain('aria-label="Mute Loop" aria-pressed="true"');
    expect(out).toContain('aria-label="Mute pipip" aria-pressed="false"');
    expect(out).not.toMatch(/aria-label="(Go to|Stop) [^"]+" aria-pressed/);
    expect(out.match(/<button type="button"/g)?.length).toBe(12);
  });

  test('the meter is decorative; a noMeter row says "playing" instead of a bar', () => {
    const out = html(<ui.SoundLocator rows={rows} getLevel={() => 0} />);
    expect(out.match(/class="sound-locator-meter" aria-hidden="true"/g)?.length).toBe(3);
    expect(out.match(/class="sound-locator-fill"/g)?.length).toBe(2);
    expect(out).toContain('<span class="sound-locator-dash">playing</span>');
  });

  test('a custom empty line and a footer', () => {
    const out = html(<ui.SoundLocator rows={[]} getLevel={() => 0} empty="All quiet." footer="Buffer 0.4 s" />);
    expect(out).toContain('<p class="sound-locator-empty">All quiet.</p>');
    expect(out).toContain('<div class="sound-locator-footer">Buffer 0.4 s</div>');
    expect(out).not.toContain('<ul');
  });
});

describe('SoundLocatePopover', () => {
  test('the button controls the hidden panel by id; nothing inside until it opens', () => {
    const out = html(<ui.SoundLocatePopover count={0} rows={rows} getLevel={() => 0} />);
    const controls = out.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(out).toContain(`id="${controls}" class="sound-locate-panel" hidden=""`);
    expect(out).toContain('aria-label="Locate sound: Nothing sounding"');
    expect(out).not.toContain('Night radio');
  });

  test('opens down by default, up on request; className is added', () => {
    expect(html(<ui.SoundLocatePopover count={1} rows={rows} getLevel={() => 0} />)).toContain('class="sound-locate opens-down"');
    expect(html(<ui.SoundLocatePopover count={1} rows={rows} getLevel={() => 0} direction="up" className="mine" />)).toContain('class="sound-locate opens-up mine"');
  });

  test('the count shows on the button, the glass icon is decorative', () => {
    const out = html(<ui.SoundLocatePopover count={3} rows={rows} getLevel={() => 0} />);
    expect(out).toContain('<span class="sound-locate-count">3</span>');
    expect(out).toMatch(/<svg[^>]*aria-hidden="true"/);
  });
});
