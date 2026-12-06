// maia-ui tests for OutputScope: its pure helpers, a draw pass against a stub canvas, and the markup.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const sine = (n: number, amp: number, period: number, phase = 0) =>
  Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * (i + phase)) / period));

describe('blockStats', () => {
  test('rms and peak of a sine, written into the given object', () => {
    const out = { rms: 0, peak: 0 };
    const r = ui.blockStats(sine(4800, 0.5, 48), out);
    expect(r).toBe(out);
    expect(r.peak).toBeCloseTo(0.5, 2);
    expect(r.rms).toBeCloseTo(0.5 / Math.SQRT2, 2);
    expect(ui.blockStats(new Float32Array(0))).toEqual({ rms: 0, peak: 0 });
  });
});

describe('findTrigger', () => {
  test('lands on a rising zero crossing, so a steady note stands still', () => {
    const buf = sine(2048, 0.3, 100, 37);
    const t = ui.findTrigger(buf, 1024, 0.03);
    expect(t).toBeGreaterThan(0);
    expect(buf[t - 1]!).toBeLessThan(0);
    expect(buf[t]!).toBeGreaterThanOrEqual(0);
    expect(buf[t + 5]!).toBeGreaterThan(buf[t]!);
  });
  test('silence free-runs from 0', () => {
    expect(ui.findTrigger(new Float32Array(2048), 1024, 0)).toBe(0);
  });
});

describe('scopeGain', () => {
  test('quiet signals are scaled up slowly, loud ones duck at once, capped both ways', () => {
    let g = 1;
    for (let i = 0; i < 200; i++) g = ui.scopeGain(0.01, g);
    expect(g).toBeGreaterThan(40);
    expect(g).toBeLessThanOrEqual(48);
    expect(ui.scopeGain(0.9, g)).toBe(1);
    expect(ui.scopeGain(0.01, 1)).toBeLessThan(10);
    expect(ui.scopeGain(0, 7)).toBe(7);
  });
});

describe('logBands', () => {
  test('rising edges within the bins, reusing the output array', () => {
    const out = new Uint16Array(33);
    const e = ui.logBands(1024, 48000, 32, 30, 16000, out);
    expect(e).toBe(out);
    for (let i = 1; i < e.length; i++) expect(e[i]!).toBeGreaterThan(e[i - 1]!);
    expect(e[32]!).toBeLessThanOrEqual(1024);
    expect(e[0]!).toBeGreaterThanOrEqual(1);
  });
});

describe('levelText and dbUnit', () => {
  test('silence, and a level in dB with a peak', () => {
    expect(ui.levelText(0, 0).short).toBe('silent');
    const t = ui.levelText(0.1, 0.5);
    expect(t.short).toBe('−20 dB · pk −6');
    expect(t.spoken).toBe('−20 dB RMS, peak −6 dB');
    expect(t.db).toBe(-20);
    expect(ui.dbUnit(-200)).toBe(0);
    expect(ui.dbUnit(0)).toBe(1);
    expect(ui.dbUnit(-48)).toBeCloseTo(0.5, 5);
  });
});

describe('scopeMode', () => {
  const base = { live: true, visible: true, hidden: false, reduceMotion: false, calm: false, performance: false, silent: false };
  test('30 fps with glow and sheen by default; nothing when idle, offscreen or hidden', () => {
    expect(ui.scopeMode(base)).toEqual({ fps: 30, glow: true, sheen: true, plain: false });
    expect(ui.scopeMode({ ...base, live: false }).fps).toBe(0);
    expect(ui.scopeMode({ ...base, visible: false }).fps).toBe(0);
    expect(ui.scopeMode({ ...base, hidden: true }).fps).toBe(0);
  });
  test('Performance mode: a plain low-fps line; Reduce Motion: 2 fps, no drift; Calm: no drift; silence: 4 fps', () => {
    expect(ui.scopeMode({ ...base, performance: true })).toEqual({ fps: 8, glow: false, sheen: false, plain: true });
    expect(ui.scopeMode({ ...base, reduceMotion: true })).toMatchObject({ fps: 2, sheen: false });
    expect(ui.scopeMode({ ...base, calm: true })).toMatchObject({ fps: 30, sheen: false });
    expect(ui.scopeMode({ ...base, silent: true }).fps).toBe(4);
  });
});

describe('colours', () => {
  test('parseColour and heatScale', () => {
    expect(ui.parseColour('#7cf')).toEqual([0x77, 0xcc, 0xff]);
    expect(ui.parseColour('#a99bff')).toEqual([0xa9, 0x9b, 0xff]);
    expect(ui.parseColour('rgba(1, 2, 3, 0.5)')).toEqual([1, 2, 3]);
    expect(ui.parseColour('var(--x)')).toBeNull();
    const h = ui.heatScale(['#000000', '#ffffff'], 3);
    expect(h).toEqual(['rgba(0,0,0,0.120)', 'rgba(128,128,128,0.560)', 'rgba(255,255,255,1.000)']);
  });
});

// A stub 2D context that counts drawing calls, and a fake analyser playing a quiet sine.
function stubCanvas() {
  const calls: Record<string, number> = {};
  const count = (k: string) => () => { calls[k] = (calls[k] ?? 0) + 1; };
  const grad = { addColorStop() {} };
  const g = new Proxy({ createLinearGradient: () => grad } as Record<string, unknown>, {
    get: (t, k: string) => (k in t ? t[k] : count(k)),
    set: () => true,
  });
  const canvas = { clientWidth: 300, clientHeight: 100, width: 0, height: 0, getContext: () => g } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}
function fakeAnalyser(amp: number): AnalyserNode {
  return {
    fftSize: 2048, frequencyBinCount: 1024, context: { sampleRate: 48000 },
    getFloatTimeDomainData(b: Float32Array) { for (let i = 0; i < b.length; i++) b[i] = amp * Math.sin(i / 9); },
    getFloatFrequencyData(b: Float32Array) { b.fill(-60); b[20] = -12; },
  } as unknown as AnalyserNode;
}

describe('ScopeRenderer', () => {
  test('draws every view from a quiet signal and reports a level', () => {
    for (const view of ui.SCOPE_VIEWS) {
      const { canvas, calls } = stubCanvas();
      let said = '';
      const r = new ui.ScopeRenderer(canvas, { label: 'Out', view, sources: () => [fakeAnalyser(0.01)], readout: (s) => { said = s; } });
      r.setLive(true);
      expect(r.step(1000)).toBe(true);
      expect(r.step(1100)).toBe(true);
      expect(said).toContain('dB');
      expect((calls.stroke ?? 0) + (calls.fillRect ?? 0)).toBeGreaterThan(0);
      expect(canvas.width).toBe(300);
      r.dispose();
    }
  });
  test('idle draws once and asks for no more frames', () => {
    const { canvas, calls } = stubCanvas();
    const r = new ui.ScopeRenderer(canvas, { label: 'Out', view: 'wave', sources: () => [] });
    expect(r.step(0)).toBe(false);
    const n = calls.stroke ?? 0;
    expect(n).toBe(1);
    expect(r.step(50)).toBe(false);
    expect(calls.stroke ?? 0).toBe(n);
    r.dispose();
  });
});

describe('OutputScope', () => {
  test('a labelled group with a canvas image, a view toggle and a level meter', () => {
    const html = renderToStaticMarkup(<ui.OutputScope label="Output" live={false} sources={() => []} height={120} />);
    expect(html).toContain('role="group" aria-label="Output"');
    expect(html).toContain('aria-label="Output: waveform above spectrum, idle"');
    expect(html).toContain('role="radiogroup" aria-label="Output view"');
    expect(html).toContain('role="meter" aria-label="Output level"');
    expect(html).toContain('aria-valuetext="silent"');
    expect(html).toContain('data-view="both"');
  });
  test('short screens start on the wave; one view hides the toggle; performance marks the root', () => {
    const html = renderToStaticMarkup(<ui.OutputScope label="Out" live={false} sources={() => []} height={56} views={['spectrum']} performance />);
    expect(html).toContain('data-view="spectrum"');
    expect(html).not.toContain('radiogroup');
    expect(html).toContain('data-performance="on"');
  });
});
