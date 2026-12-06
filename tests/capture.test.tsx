// maia-ui tests for CaptureButton: the markup contract (described by its caption, key shortcut, busy) and the fill.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('CaptureButton', () => {
  test('while listening it shows the window, fills the ring and names its key', () => {
    const out = html(<ui.CaptureButton onCapture={noop} held={30} window={60} shortcut="Shift+R" />);
    expect(out).toContain('data-on="true"');
    expect(out).toContain('--capture-fill:0.500');
    expect(out).toContain('listening back 30 s of 60 · Shift+R');
    expect(out).toContain('aria-keyshortcuts="Shift+R"');
    const described = out.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(described).toBeTruthy();
    expect(out).toContain(`id="${described}"`);
    expect(out).toContain('>Capture<');
  });

  test('off, it says so and the ring is empty; busy disables it', () => {
    const off = html(<ui.CaptureButton onCapture={noop} offText="audio off, MIDI only" />);
    expect(off).not.toContain('data-on');
    expect(off).toContain('audio off, MIDI only');
    expect(off).toContain('--capture-fill:0.000');
    const busy = html(<ui.CaptureButton onCapture={noop} held={5} window={30} busy verb="watching back" />);
    expect(busy).toContain('Saving…');
    expect(busy).toContain('disabled=""');
    expect(busy).toContain('aria-busy="true"');
    expect(busy).toContain('watching back 5 s of 30');
  });

  test('captureFill clamps to 0..1 and is 0 when off', () => {
    expect(ui.captureFill(15, 60)).toBe(0.25);
    expect(ui.captureFill(90, 60)).toBe(1);
    expect(ui.captureFill(10, 0)).toBe(0);
    expect(ui.captureFill(undefined, 30)).toBe(0);
  });
});
