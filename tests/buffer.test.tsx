// BufferWave and TrimView: the peak folding, the frame rates, the marker rules, and the names a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as b from '../src/components/Buffer';

describe('BufferWave', () => {
  test('peaks fold right-aligned: the newest at the right, the unfilled window empty', () => {
    const p = { lo: new Float32Array([-0.5, -1]), hi: new Float32Array([0.5, 1]), count: 2 };
    const f = b.foldPeaks(p, 4, 4);
    expect([...f.hi].map((x) => (Number.isNaN(x) ? null : x))).toEqual([null, null, 0.5, 1]);
    const g = b.foldPeaks({ lo: new Float32Array(8).fill(-0.2), hi: new Float32Array(8).fill(0.3), count: 8 }, 8, 2);
    expect(Math.abs(g.hi[0]! - 0.3)).toBeLessThan(1e-6);
    expect(b.foldPeaks({ lo: [], hi: [], count: 0 }, 10, 5).lo.every(Number.isNaN)).toBe(true);
  });
  test('frame rates: calm under Reduce Motion, Calm and Performance; none when off or hidden', () => {
    const e = { on: true, visible: true, hidden: false, reduceMotion: false, calm: false, performance: false };
    expect(b.bufferFps(e)).toBe(30);
    expect(b.bufferFps({ ...e, reduceMotion: true })).toBe(4);
    expect(b.bufferFps({ ...e, calm: true })).toBe(4);
    expect(b.bufferFps({ ...e, performance: true })).toBe(2);
    expect(b.bufferFps({ ...e, on: false })).toBe(0);
    expect(b.bufferFps({ ...e, hidden: true })).toBe(0);
  });
  test('levels in dB', () => { expect(b.peakDb(1)).toBe(0); expect(b.peakDb(0)).toBe(-60); expect(Math.round(b.peakDb(0.5))).toBe(-6); });
  test('off reads "sound off"', () => {
    const h = renderToStaticMarkup(<b.BufferWave peaks={() => null} capacity={10} on={false} label="Look-back" level={() => 0} />);
    expect(h).toContain('aria-label="Look-back: sound off"');
    expect(h).toContain('buffer-wave-meter');
  });
});

describe('TrimView', () => {
  test('markers stay in order and the fade inside', () => {
    expect(b.clampMarks({ start: 0.6, loop: 0.2, end: 0.5, fade: 0 }, 'start')).toMatchObject({ start: 0.498, end: 0.5 });
    const m = b.clampMarks({ start: 0.1, loop: 0.05, end: 0.9, fade: 2 }, 'loop');
    expect(m.loop).toBe(0.1);
    expect(m.fade).toBeCloseTo(0.4);
    expect(b.clampMarks({ start: 0.2, loop: 0.8, end: 0.5, fade: 0 }, 'end').loop).toBeLessThan(0.5);
  });
  test('each marker is a named slider; tune and gain read out', () => {
    const h = renderToStaticMarkup(<b.TrimView channels={[new Float32Array(4), new Float32Array(4)]} label="Take" seconds={4} tune={-2} gain={1.5}
      marks={{ start: 0, loop: 0.25, end: 1, fade: 0.1 }} onMarks={() => {}} />);
    for (const n of ['Start marker', 'Loop marker', 'End marker', 'Fade marker']) expect(h).toContain(`aria-label="${n}"`);
    expect(h).toContain('-2.0 st');
    expect(h).toContain('+1.5 dB');
    expect(h).toContain('Take, left');
  });
});
