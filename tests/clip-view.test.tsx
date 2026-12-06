// maia-ui tests for ClipView: peaks, regions, frame rates, a draw pass against a stub canvas, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('clipPeaks', () => {
  test('min and max per column across channels, reusing the output', () => {
    const l = Float32Array.from([0, 0.5, -0.2, 0, 0, 0, 0.1, -0.9]);
    const r = Float32Array.from([0, -0.7, 0, 0, 0.3, 0, 0, 0]);
    const p = ui.clipPeaks([l, r], 2);
    expect([...p.hi].map((v) => +v.toFixed(2))).toEqual([0.5, 0.3]);
    expect([...p.lo].map((v) => +v.toFixed(2))).toEqual([-0.7, -0.9]);
    expect(ui.clipPeaks([l, r], 2, p)).toBe(p);
    expect(ui.clipPeaks([], 3).hi.every((v) => v === 0)).toBe(true);
  });
});

describe('regionAt and clipFps', () => {
  test('finds the region under a position', () => {
    const rs = [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }];
    expect(ui.regionAt(rs, 0.2)).toBe(0);
    expect(ui.regionAt(rs, 0.5)).toBe(1);
    expect(ui.regionAt(rs, 1)).toBe(-1);
  });
  test('30 fps while playing; 8 in Performance mode, 4 under Reduce Motion; none when stopped, offscreen or hidden', () => {
    const b = { playing: true, visible: true, hidden: false, reduceMotion: false, performance: false };
    expect(ui.clipFps(b)).toBe(30);
    expect(ui.clipFps({ ...b, performance: true })).toBe(8);
    expect(ui.clipFps({ ...b, reduceMotion: true })).toBe(4);
    expect(ui.clipFps({ ...b, playing: false })).toBe(0);
    expect(ui.clipFps({ ...b, visible: false })).toBe(0);
    expect(ui.clipFps({ ...b, hidden: true })).toBe(0);
  });
});

function stubCanvas() {
  const calls: Record<string, number> = {};
  const ctx = () => new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) } as Record<string, unknown>, {
    get: (t, k: string) => (k in t ? t[k] : () => { calls[k] = (calls[k] ?? 0) + 1; }),
    set: () => true,
  });
  const g = ctx();
  const canvas = { clientWidth: 200, clientHeight: 80, width: 0, height: 0, getContext: () => g } as unknown as HTMLCanvasElement;
  (globalThis as Record<string, unknown>).OffscreenCanvas = class { width: number; height: number; constructor(w: number, h: number) { this.width = w; this.height = h; } getContext() { return ctx(); } };
  return { canvas, calls };
}

describe('ClipRenderer', () => {
  test('builds the still layer once, then draws the playhead each frame while playing', () => {
    const { canvas, calls } = stubCanvas();
    let pos: number | null = 0.3;
    const audio = [Float32Array.from({ length: 4000 }, (_, i) => Math.sin(i / 7) * 0.5)];
    const r = new ui.ClipRenderer(canvas, {
      channels: audio, markers: [0.25, 0.5, 0.75], regions: [{ start: 0, end: 0.5, tint: '#ff8fd6' }, { start: 0.5, end: 1 }], selected: 1,
      position: () => pos,
    });
    expect(r.step(0)).toBe(true);
    expect(canvas.width).toBe(200);
    const fills = calls.fill ?? 0;
    expect(fills).toBeGreaterThan(0);
    expect(r.step(40)).toBe(true);
    expect(calls.fill ?? 0).toBe(fills); // the waveform is not redrawn per frame
    expect(calls.drawImage ?? 0).toBeGreaterThanOrEqual(2);
    pos = null;
    r.wake();
    expect(r.step(80)).toBe(false);
    r.dispose();
  });
});

describe('ClipView', () => {
  test('an image named for the clip, sized, with a caption', () => {
    const html = renderToStaticMarkup(<ui.ClipView channels={null} label="The break" height={140} caption="Break" />);
    expect(html).toContain('role="img" aria-label="The break, empty"');
    expect(html).toContain('height:140px');
    expect(html).toContain('clip-view-caption');
  });
});

describe('OutputScope resizable', () => {
  test('a separator handle with its height range', () => {
    const html = renderToStaticMarkup(<ui.OutputScope label="Output" live={false} sources={() => []} height={180} resizable />);
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-label="Output height"');
    expect(html).toContain('aria-valuenow="180"');
    expect(html).toContain('height:180px');
  });
});
