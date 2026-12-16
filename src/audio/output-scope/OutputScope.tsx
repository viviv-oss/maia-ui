// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// OutputScope: a live output visualiser for an audio engine, drawn into one canvas from the engine's own AnalyserNode
// (it never makes an analyser of its own). Four views, chosen with a Segmented toggle:
//   wave       an auto-scaled, triggered oscilloscope, so a quiet signal still shows its shape, with the peak envelope
//              (a faint band) and the RMS level (two guide lines); a second source (a layer) draws as a dim trace
//   spectrum   log-frequency, a smoothed filled curve with peak hold
//   both       the two stacked
//   waterfall  a scrolling spectrogram
// Brand-neutral: colours come from the `palette` prop or the --os-* custom properties (accent tokens by default).
// Cheap on purpose: one shared frame ticker for every scope on the page, capped at 30 fps, paused offscreen, in a
// hidden tab and when not live; no allocation per frame (buffers, gradients and colour tables are built on resize).
// Comfort: Reduce Motion (OS or <html data-motion="reduce">) drops to 2 fps with no sheen drift; Calm visuals
// (data-calm="on") stops the sheen drift; Performance mode (the `performance` prop, or <html data-performance="on">)
// draws one plain line at 8 fps with no glow. A numeric level readout (role="meter") updates four times a second.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Segmented } from '../../components/Controls';
import { type FrameClient, addFrameClient, frameClients, frameEnv as env, kickFrames as kick } from '../../components/frameLoop';
import { captureDrag } from '../../lib/dragLock';

export type ScopeView = 'wave' | 'spectrum' | 'both' | 'waterfall';

export interface ScopePalette {
  /** Two to six colours, swept left to right as an iridescent gradient (and the waterfall's heat scale). */
  stops: readonly string[];
  /** The thin bright core drawn over the trace. */
  core?: string;
  /** The layer trace, RMS guides and idle line. */
  dim?: string;
}

/* ----------------------------------------------------------------------------------------------------------------
 * Pure helpers (tested)
 * -------------------------------------------------------------------------------------------------------------- */

export interface BlockStats { rms: number; peak: number }

/** RMS and peak of buf[from, to). Writes into `out` so a frame loop allocates nothing. */
export function blockStats(buf: ArrayLike<number>, out: BlockStats = { rms: 0, peak: 0 }, from = 0, to = buf.length): BlockStats {
  let ss = 0, pk = 0;
  for (let i = from; i < to; i++) { const x = buf[i]!; ss += x * x; const a = x < 0 ? -x : x; if (a > pk) pk = a; }
  out.rms = to > from ? Math.sqrt(ss / (to - from)) : 0;
  out.peak = pk;
  return out;
}

/** Index of the first rising zero crossing that follows a dip below -threshold, searched so that `span` samples
 *  still fit after it. 0 when there is none (noise, silence), so the trace free-runs. */
export function findTrigger(buf: ArrayLike<number>, span: number, threshold = 0): number {
  const end = buf.length - span;
  let armed = false;
  for (let i = 1; i < end; i++) {
    const x = buf[i]!;
    if (x < -threshold) armed = true;
    else if (armed && x >= 0 && buf[i - 1]! < 0) return i;
  }
  return 0;
}

/** Auto-scale for the oscilloscope: aim the peak at 85% of the half-height, between 1x and `max`x. Ducks at once when
 *  the signal gets louder (never clips), rises slowly when it gets quieter (no pumping). Silence holds the last gain. */
export function scopeGain(peak: number, prev: number, max = 48): number {
  if (!(peak > 1e-4)) return prev;
  const target = Math.min(max, Math.max(1, 0.85 / peak));
  return target < prev ? target : prev + (target - prev) * 0.08;
}

/** Log-spaced band edges (count + 1 FFT bin indices, strictly rising where the bins allow) from fMin to fMax Hz. */
export function logBands(binCount: number, sampleRate: number, count: number, fMin = 30, fMax = 16000, out?: Uint16Array): Uint16Array {
  const e = out && out.length === count + 1 ? out : new Uint16Array(count + 1);
  const hz = sampleRate / 2 / binCount;
  const top = Math.min(fMax, sampleRate / 2);
  for (let i = 0; i <= count; i++) {
    const f = fMin * Math.pow(top / fMin, i / count);
    const b = Math.min(binCount, Math.max(1, Math.round(f / hz)));
    e[i] = i && b <= e[i - 1]! ? Math.min(binCount, e[i - 1]! + 1) : b;
  }
  return e;
}

/** A dB value as 0..1 between floor and ceiling. */
export const dbUnit = (db: number, floor = -90, ceil = -6) => (db <= floor ? 0 : db >= ceil ? 1 : (db - floor) / (ceil - floor));

const toDb = (x: number) => (x > 1e-5 ? 20 * Math.log10(x) : -Infinity);
const fmtDb = (db: number) => `${db < -0.5 ? '−' : ''}${Math.abs(Math.round(db))}`;

/** The readout: short text for the eye and a full sentence for a screen reader. */
export function levelText(rms: number, peak: number): { short: string; spoken: string; db: number } {
  const r = toDb(rms), p = toDb(peak);
  if (!Number.isFinite(p)) return { short: 'silent', spoken: 'silent', db: -100 };
  const rr = Number.isFinite(r) ? r : -100;
  return { short: `${fmtDb(rr)} dB · pk ${fmtDb(p)}`, spoken: `${fmtDb(rr)} dB RMS, peak ${fmtDb(p)} dB`, db: Math.max(-100, Math.round(rr)) };
}

export interface ScopeEnv { live: boolean; visible: boolean; hidden: boolean; reduceMotion: boolean; calm: boolean; performance: boolean; silent: boolean }
export interface ScopeMode { fps: number; glow: boolean; sheen: boolean; plain: boolean }

/** How often and how richly to draw. fps 0 means: draw the idle frame once and stop. */
export function scopeMode(e: ScopeEnv): ScopeMode {
  if (!e.live || !e.visible || e.hidden) return { fps: 0, glow: !e.performance, sheen: false, plain: e.performance };
  if (e.performance) return { fps: 8, glow: false, sheen: false, plain: true }; // PERFORMANCE_FPS in theme/comfort.ts
  if (e.reduceMotion) return { fps: 2, glow: true, sheen: false, plain: false };
  if (e.silent) return { fps: 4, glow: true, sheen: false, plain: false };
  return { fps: 30, glow: true, sheen: !e.calm, plain: false };
}

/** '#rgb', '#rrggbb' or 'rgb(a)(…)' as [r, g, b]; null if it can't be read. */
export function parseColour(c: string): [number, number, number] | null {
  const s = c.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) { const h = m[1]!; return [parseInt(h[0]! + h[0], 16), parseInt(h[1]! + h[1], 16), parseInt(h[2]! + h[2], 16)]; }
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s);
  if (m) { const h = m[1]!; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

/** `n` CSS colours sweeping the stops, alpha rising with the index (the waterfall's heat scale). */
export function heatScale(stops: readonly string[], n = 32): string[] {
  const rgb = stops.map(parseColour).filter((x): x is [number, number, number] => !!x);
  if (!rgb.length) rgb.push([200, 200, 255]);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), f = t * (rgb.length - 1), k = Math.min(rgb.length - 2, Math.floor(f));
    const a = rgb[Math.max(0, k)]!, b = rgb[Math.min(rgb.length - 1, k + 1)]!, u = rgb.length > 1 ? f - k : 0;
    const mix = (j: number) => Math.round(a[j]! + (b[j]! - a[j]!) * u);
    out.push(`rgba(${mix(0)},${mix(1)},${mix(2)},${(0.12 + 0.88 * t).toFixed(3)})`);
  }
  return out;
}

/* ----------------------------------------------------------------------------------------------------------------
 * Cost report (the ticker, visibility and comfort attributes live in frameLoop.ts)
 * -------------------------------------------------------------------------------------------------------------- */

/** Draw cost of every live scope on the page: average ms per drawn frame and frames per second, over the last second. */
export function outputScopeCost(): { label: string; ms: number; fps: number }[] {
  return [...frameClients()].filter((c): c is ScopeRenderer => c instanceof ScopeRenderer).map((r) => ({ label: r.label, ms: +r.costMs.toFixed(3), fps: r.costFps }));
}

/* ----------------------------------------------------------------------------------------------------------------
 * The renderer (plain DOM, no React)
 * -------------------------------------------------------------------------------------------------------------- */

const SHEEN_STEPS = 16, SHEEN_PERIOD = 9000, HOLD_MS = 900, MAX_PTS = 320;
type G = CanvasRenderingContext2D;

export interface ScopeRendererOptions {
  label: string;
  sources: () => readonly (AnalyserNode | null | undefined)[];
  view: ScopeView;
  palette?: ScopePalette;
  performance?: boolean;
  readout?: (short: string, spoken: string, db: number) => void;
}

export class ScopeRenderer implements FrameClient {
  label: string;
  view: ScopeView;
  live = false;
  costMs = 0;
  costFps = 0;
  private g: G | null;
  private w = 0; private h = 0; private dpr = 1; private cssW = 0;
  private dirty = true;
  private visible = true;
  private nextAt = 0;
  private drewIdle = false;
  private an: (AnalyserNode | null)[] = [null, null];
  private srcAt = -1e9;
  private time = new Float32Array(2048);
  private time2 = new Float32Array(2048);
  private freq = new Float32Array(1024);
  private bands = new Float32Array(0);
  private holds = new Float32Array(0);
  private holdT = new Float64Array(0);
  private edges: Uint16Array = new Uint16Array(0);
  private edgesFor = '';
  private ys = new Float32Array(MAX_PTS);
  private lo = new Float32Array(MAX_PTS);
  private hi = new Float32Array(MAX_PTS);
  private st: BlockStats = { rms: 0, peak: 0 };
  private st2: BlockStats = { rms: 0, peak: 0 };
  private gain = 1;
  private lastLoud = 0;
  private lastFrame = 0;
  private readAt = 0;
  private sheens: CanvasGradient[] = [];
  private heat: string[] = [];
  private core = '#fff'; private dim = 'rgba(255,255,255,0.35)';
  private ro: ResizeObserver | null = null;
  private off: () => void = () => {};
  private costAcc = 0; private costN = 0; private costAt = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private opts: ScopeRendererOptions) {
    this.label = opts.label;
    this.view = opts.view;
    this.g = canvas.getContext('2d');
    if (typeof ResizeObserver === 'function') { this.ro = new ResizeObserver(() => { this.dirty = true; this.wake(); }); this.ro.observe(canvas); }
    this.off = addFrameClient(canvas, this);
    this.wake();
  }

  update(opts: Partial<ScopeRendererOptions>) {
    if (opts.palette !== undefined && opts.palette !== this.opts.palette) this.dirty = true;
    if (opts.view && opts.view !== this.view) { this.view = opts.view; this.dirty = true; }
    if (opts.label) this.label = opts.label;
    this.opts = { ...this.opts, ...opts };
    this.srcAt = -1e9;
    this.wake();
  }
  setLive(live: boolean) { if (live !== this.live) { this.live = live; this.wake(); } }
  setVisible(v: boolean) { if (v !== this.visible) { this.visible = v; this.wake(); } }
  /** Draw again on the next frame (settings, size or state changed). */
  wake() { this.drewIdle = false; this.nextAt = 0; kick(); }

  dispose() {
    this.off();
    this.ro?.disconnect();
  }

  private mode(now: number): ScopeMode {
    return scopeMode({
      live: this.live, visible: this.visible, hidden: typeof document !== 'undefined' && document.hidden,
      reduceMotion: env.reduceMotion, calm: env.calm, performance: this.opts.performance ?? env.performance,
      silent: now - this.lastLoud > 500,
    });
  }

  /** Called by the ticker. Returns true while it wants more frames. */
  step(now: number): boolean {
    const m = this.mode(now);
    if (m.fps === 0) {
      if (!this.drewIdle) { this.drewIdle = true; this.draw(now, m, false); }
      return false;
    }
    if (now >= this.nextAt) {
      this.nextAt = now + 1000 / m.fps - 4; // a little early, so 30 fps lands on every second vsync
      const t0 = performance.now();
      this.draw(now, m, true);
      this.costAcc += performance.now() - t0; this.costN++;
      if (now - this.costAt >= 1000) {
        this.costMs = this.costN ? this.costAcc / this.costN : 0; this.costFps = this.costN;
        this.costAcc = 0; this.costN = 0; this.costAt = now;
      }
    }
    return true;
  }

  private resize() {
    const c = this.canvas, g = this.g!;
    this.dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    this.cssW = c.clientWidth;
    this.w = c.width = Math.max(1, Math.round(c.clientWidth * this.dpr));
    this.h = c.height = Math.max(1, Math.round(c.clientHeight * this.dpr));
    const css = typeof getComputedStyle === 'function' ? getComputedStyle(c) : null;
    const v = (n: string, d: string) => css?.getPropertyValue(n).trim() || d;
    const p = this.opts.palette;
    const stops = p?.stops.length ? p.stops : [v('--os-1', '#8fb3ff'), v('--os-2', '#c79bff'), v('--os-3', '#8fb3ff'), v('--os-4', '#c79bff')];
    this.core = p?.core ?? v('--os-core', '#f6f6f3');
    this.dim = p?.dim ?? v('--os-dim', 'rgba(246,246,243,0.34)');
    // the sheen: a gradient twice the width, its colours repeated, shifted one step per phase so it can drift
    this.sheens.length = 0;
    const n = stops.length;
    for (let s = 0; s < SHEEN_STEPS; s++) {
      const off = (s / SHEEN_STEPS) * this.w;
      const gr = g.createLinearGradient(-off, 0, 2 * this.w - off, 0);
      for (let k = 0; k <= 2 * n; k++) gr.addColorStop(k / (2 * n), stops[k % n]!);
      this.sheens.push(gr);
    }
    this.heat = heatScale(stops, 32);
    const count = Math.max(16, Math.min(96, Math.round(this.cssW / 7)));
    if (this.bands.length !== count) {
      this.bands = new Float32Array(count); this.holds = new Float32Array(count); this.holdT = new Float64Array(count);
      this.edgesFor = '';
    }
    this.srcAt = -1e9;
    this.dirty = false;
    g.clearRect(0, 0, this.w, this.h);
  }

  private refreshSources(now: number) {
    if (now - this.srcAt < 250) return;
    this.srcAt = now;
    let list: readonly (AnalyserNode | null | undefined)[] = [];
    try { list = this.opts.sources(); } catch { list = []; }
    this.an[0] = list[0] ?? null; this.an[1] = list[1] ?? null;
    for (let k = 0; k < 2; k++) {
      const a = this.an[k];
      if (a && (k ? this.time2 : this.time).length !== a.fftSize) { if (k) this.time2 = new Float32Array(a.fftSize); else this.time = new Float32Array(a.fftSize); }
    }
    const a = this.an[0];
    if (a) {
      if (this.freq.length !== a.frequencyBinCount) this.freq = new Float32Array(a.frequencyBinCount);
      const key = `${a.frequencyBinCount}|${a.context.sampleRate}|${this.bands.length}`;
      if (key !== this.edgesFor) { this.edges = logBands(a.frequencyBinCount, a.context.sampleRate, this.bands.length, 30, 16000, this.edges); this.edgesFor = key; }
    }
  }

  private draw(now: number, m: ScopeMode, live: boolean) {
    const g = this.g;
    if (!g) return;
    if (this.dirty || this.canvas.clientWidth !== this.cssW) this.resize();
    const { w, h } = this;
    const dt = this.lastFrame ? Math.min(0.5, (now - this.lastFrame) / 1000) : 0;
    this.lastFrame = now;
    if (live) this.refreshSources(now);
    const a = live ? this.an[0] : null, b = live ? this.an[1] : null;

    // levels (both sources) for the readout and the silence check
    let rms = 0, peak = 0;
    if (a) { a.getFloatTimeDomainData(this.time); blockStats(this.time, this.st); rms = this.st.rms; peak = this.st.peak; }
    if (b) { b.getFloatTimeDomainData(this.time2); blockStats(this.time2, this.st2); rms = Math.sqrt(rms * rms + this.st2.rms * this.st2.rms); peak = Math.max(peak, this.st2.peak); }
    if (peak > 1e-4) this.lastLoud = now;
    if (now - this.readAt >= 250 || !live) {
      this.readAt = now;
      const t = levelText(rms, peak);
      this.opts.readout?.(t.short, t.spoken, t.db);
    }

    const sheen = this.sheens[m.sheen ? Math.floor(((now % SHEEN_PERIOD) / SHEEN_PERIOD) * SHEEN_STEPS) : 0] ?? this.core;
    if (this.view === 'waterfall') { this.drawWaterfall(g, a, m, dt, now, live); return; }
    g.clearRect(0, 0, w, h);
    if (this.view === 'wave') this.drawWave(g, a, b, 0, h, m, sheen);
    else if (this.view === 'spectrum') this.drawSpectrum(g, a, 0, h, m, sheen, dt, now);
    else {
      const split = Math.round(h * 0.5);
      this.drawWave(g, a, b, 0, split, m, sheen);
      g.globalAlpha = 0.5; g.fillStyle = this.dim; g.fillRect(0, split, w, Math.max(1, Math.round(this.dpr * 0.5))); g.globalAlpha = 1;
      this.drawSpectrum(g, a, split, h, m, sheen, dt, now);
    }
  }

  private stroke(g: G, m: ScopeMode, sheen: CanvasGradient | string, width: number) {
    const d = this.dpr;
    if (m.plain) { g.globalAlpha = 0.9; g.strokeStyle = this.core; g.lineWidth = 1.1 * d; g.stroke(); g.globalAlpha = 1; return; }
    if (m.glow) { g.globalAlpha = 0.16; g.strokeStyle = sheen; g.lineWidth = width * 4 * d; g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = sheen; g.lineWidth = width * d; g.stroke();
    g.globalAlpha = 0.55; g.strokeStyle = this.core; g.lineWidth = Math.max(0.6, width * 0.4) * d; g.stroke();
    g.globalAlpha = 1;
  }

  private drawWave(g: G, a: AnalyserNode | null, b: AnalyserNode | null, y0: number, y1: number, m: ScopeMode, sheen: CanvasGradient | string) {
    const w = this.w, mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (!a) {
      g.globalAlpha = 0.6; g.strokeStyle = this.dim; g.lineWidth = this.dpr;
      g.beginPath(); g.moveTo(0, mid); g.lineTo(w, mid); g.stroke(); g.globalAlpha = 1;
      return;
    }
    const buf = this.time, st = this.st;
    this.gain = scopeGain(st.peak, this.gain);
    const amp = half * 0.92 * this.gain;
    const span = Math.min(1024, buf.length >> 1);
    const t = findTrigger(buf, span, st.peak * 0.1);
    const n = Math.max(8, Math.min(MAX_PTS, Math.round(this.cssW / (m.plain ? 3 : 2))));
    const per = span / n;
    for (let i = 0; i < n; i++) {
      const s = t + Math.floor(i * per), e = Math.max(s + 1, t + Math.floor((i + 1) * per));
      let lo = 1, hi = -1;
      for (let j = s; j < e; j++) { const x = buf[j]!; if (x < lo) lo = x; if (x > hi) hi = x; }
      this.lo[i] = lo; this.hi[i] = hi; this.ys[i] = buf[t + Math.floor((i + 0.5) * per)]!;
    }
    const clampY = (v: number) => Math.max(y0 + 1, Math.min(y1 - 1, mid - v * amp));
    const xAt = (i: number) => (i / (n - 1)) * w;
    if (!m.plain) {
      // peak envelope: the band between each column's min and max
      g.beginPath();
      for (let i = 0; i < n; i++) g.lineTo(xAt(i), clampY(this.hi[i]!));
      for (let i = n - 1; i >= 0; i--) g.lineTo(xAt(i), clampY(this.lo[i]!));
      g.closePath(); g.globalAlpha = 0.13; g.fillStyle = sheen; g.fill();
      // RMS guides
      const r = Math.min(half - 1, st.rms * amp);
      g.globalAlpha = 0.45; g.fillStyle = this.dim;
      const lw = Math.max(1, Math.round(this.dpr * 0.75));
      g.fillRect(0, Math.round(mid - r), w, lw); g.fillRect(0, Math.round(mid + r), w, lw);
      g.globalAlpha = 1;
    }
    if (b) {
      const buf2 = this.time2, t2 = findTrigger(buf2, span, this.st2.peak * 0.1);
      g.beginPath();
      for (let i = 0; i < n; i++) g.lineTo(xAt(i), clampY(buf2[t2 + Math.floor((i + 0.5) * per)]!));
      g.globalAlpha = 0.6; g.strokeStyle = this.dim; g.lineWidth = this.dpr; g.stroke(); g.globalAlpha = 1;
    }
    g.beginPath();
    for (let i = 0; i < n; i++) g.lineTo(xAt(i), clampY(this.ys[i]!));
    this.stroke(g, m, sheen, 1.6);
  }

  /** Smoothed band levels with peak hold, from the main analyser. */
  private analyse(a: AnalyserNode, dt: number, now: number) {
    a.getFloatFrequencyData(this.freq);
    const f = this.freq, e = this.edges, n = this.bands.length;
    const sr = a.context.sampleRate, hz = sr / 2 / f.length;
    const fall = Math.min(1, dt * 2.2), holdFall = dt * 0.7;
    for (let i = 0; i < n; i++) {
      let db = -200;
      const s = e[i]!, t = Math.max(s + 1, e[i + 1]!);
      for (let j = s; j < t && j < f.length; j++) if (f[j]! > db) db = f[j]!;
      // a gentle +3 dB per octave tilt about 1 kHz, so music reads level rather than sloping away
      db += 3 * Math.log2(Math.max(1, ((s + t) / 2) * hz) / 1000);
      const u = dbUnit(db, -100, -24); // per-bin levels sit well below the signal's overall level
      const v = this.bands[i]!;
      this.bands[i] = u > v ? u : v - (v - u) * fall;
      if (u >= this.holds[i]!) { this.holds[i] = u; this.holdT[i] = now; }
      else if (now - this.holdT[i]! > HOLD_MS) this.holds[i] = Math.max(u, this.holds[i]! - holdFall);
    }
  }

  private drawSpectrum(g: G, a: AnalyserNode | null, y0: number, y1: number, m: ScopeMode, sheen: CanvasGradient | string, dt: number, now: number) {
    const w = this.w, n = this.bands.length, hgt = (y1 - y0) - 2 * this.dpr, base = y1 - this.dpr;
    if (a) this.analyse(a, dt, now);
    else { this.bands.fill(0); this.holds.fill(0); }
    const xAt = (i: number) => ((i + 0.5) / n) * w;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, base - this.bands[0]! * hgt);
    for (let i = 0; i < n; i++) g.lineTo(xAt(i), base - this.bands[i]! * hgt);
    g.lineTo(w, base - this.bands[n - 1]! * hgt);
    if (!m.plain) {
      g.lineTo(w, y1); g.lineTo(0, y1); g.closePath();
      g.globalAlpha = 0.2; g.fillStyle = sheen; g.fill(); g.globalAlpha = 1;
      g.beginPath();
      g.moveTo(0, base - this.bands[0]! * hgt);
      for (let i = 0; i < n; i++) g.lineTo(xAt(i), base - this.bands[i]! * hgt);
      g.lineTo(w, base - this.bands[n - 1]! * hgt);
    }
    this.stroke(g, m, sheen, 1.3);
    if (!m.plain && a) {
      const half = Math.max(1, w / n / 2 - this.dpr);
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const v = this.holds[i]!;
        if (v < 0.03) continue;
        const y = Math.round(base - v * hgt), x = xAt(i);
        g.moveTo(x - half, y); g.lineTo(x + half, y);
      }
      g.globalAlpha = 0.7; g.strokeStyle = this.core; g.lineWidth = this.dpr; g.stroke(); g.globalAlpha = 1;
    }
  }

  private drawWaterfall(g: G, a: AnalyserNode | null, m: ScopeMode, dt: number, now: number, live: boolean) {
    const w = this.w, h = this.h, n = this.bands.length;
    if (!live || !a) {
      if (!live) { g.clearRect(0, 0, w, h); g.globalAlpha = 0.6; g.fillStyle = this.dim; g.fillRect(0, h - this.dpr, w, this.dpr); g.globalAlpha = 1; }
      return;
    }
    this.analyse(a, dt, now);
    const col = Math.max(1, Math.round(this.dpr * (m.plain ? 3 : 2)));
    g.globalCompositeOperation = 'copy';
    g.drawImage(this.canvas, -col, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(w - col, 0, col, h);
    const rowH = h / n, heat = this.heat, top = heat.length - 1;
    for (let i = 0; i < n; i++) {
      const v = this.bands[i]!;
      if (v < 0.05) continue;
      g.fillStyle = m.plain ? this.core : heat[Math.min(top, Math.floor(v * top))]!;
      if (m.plain) g.globalAlpha = v;
      g.fillRect(w - col, Math.floor(h - (i + 1) * rowH), col, Math.ceil(rowH));
    }
    g.globalAlpha = 1;
  }
}

/* ----------------------------------------------------------------------------------------------------------------
 * The React component
 * -------------------------------------------------------------------------------------------------------------- */

const VIEW_LABEL: Record<ScopeView, string> = { wave: 'Wave', spectrum: 'Spectrum', both: 'Both', waterfall: 'Waterfall' };
const VIEW_SPOKEN: Record<ScopeView, string> = {
  wave: 'waveform', spectrum: 'spectrum', both: 'waveform above spectrum', waterfall: 'spectrogram waterfall',
};
export const SCOPE_VIEWS: readonly ScopeView[] = ['wave', 'spectrum', 'both', 'waterfall'];

export interface OutputScopeProps {
  /** The engine's analysers, main first (a second, e.g. a layer, draws as a dim trace and adds to the level). Read
   *  four times a second, so a closure over an engine that loads later is fine. */
  sources: () => readonly (AnalyserNode | null | undefined)[];
  /** Draw only while true; otherwise a quiet idle line, and no frames at all. */
  live: boolean;
  /** Accessible name, e.g. "Output". */
  label: string;
  /** Canvas height in px (default 96). */
  height?: number;
  /** Controlled view. */
  view?: ScopeView;
  /** Starting view (default: both when height ≥ 120, else wave). */
  defaultView?: ScopeView;
  onViewChange?: (v: ScopeView) => void;
  /** Views offered in the toggle (default all four). One or none hides the toggle. */
  views?: readonly ScopeView[];
  /** Remember the chosen view in localStorage under this key. */
  storageKey?: string;
  /** Colours; else the --os-* custom properties. */
  palette?: ScopePalette;
  /** Force Performance mode on or off; else <html data-performance="on">. */
  performance?: boolean;
  /** Show the numeric level readout (default true; the meter stays for screen readers either way). */
  readout?: boolean;
  /** A small caption in the screen's corner. */
  caption?: string;
  /** Show a drag handle under the screen to change its height (remembered under storageKey + ':h'). */
  resizable?: boolean;
  /** Limits for the handle (default 72 and 420 px). */
  minHeight?: number;
  maxHeight?: number;
  className?: string;
  style?: CSSProperties;
}

const readStored = (key?: string): ScopeView | null => {
  if (!key) return null;
  try { const v = localStorage.getItem(key); return v && (SCOPE_VIEWS as readonly string[]).includes(v) ? (v as ScopeView) : null; } catch { return null; }
};

export function OutputScope({
  sources, live, label, height = 96, view, defaultView, onViewChange, views = SCOPE_VIEWS, storageKey, palette, performance,
  readout = true, caption, className, style, resizable = false, minHeight = 72, maxHeight = 420,
}: OutputScopeProps) {
  const [h, setH] = useState(height);
  useEffect(() => {
    if (!storageKey || !resizable) { setH(height); return; }
    try { const v = Number(localStorage.getItem(`${storageKey}:h`)); setH(v >= minHeight && v <= maxHeight ? v : height); } catch { setH(height); }
  }, [height, storageKey, resizable, minHeight, maxHeight]);
  const keepH = (v: number) => {
    const c = Math.round(Math.max(minHeight, Math.min(maxHeight, v)));
    setH(c);
    if (storageKey) { try { localStorage.setItem(`${storageKey}:h`, String(c)); } catch { /* private mode */ } }
  };
  const drag = useRef<{ y: number; h: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const r = useRef<ScopeRenderer | null>(null);
  const fallback = defaultView ?? (height >= 120 && views.includes('both') ? 'both' : views[0] ?? 'wave');
  const [own, setOwn] = useState<ScopeView>(fallback);
  useEffect(() => { const s = readStored(storageKey); if (s && views.includes(s)) setOwn(s); }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = view ?? own;
  const choose = (v: ScopeView) => {
    if (view === undefined) setOwn(v);
    if (storageKey) { try { localStorage.setItem(storageKey, v); } catch { /* private mode */ } }
    onViewChange?.(v);
  };
  const src = useRef(sources);
  src.current = sources;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const rr = new ScopeRenderer(c, {
      label, view: current, palette, performance, sources: () => src.current(),
      readout: (short, spoken, db) => {
        if (text.current && text.current.textContent !== short) text.current.textContent = short;
        const el = meter.current;
        if (el && el.getAttribute('aria-valuetext') !== spoken) { el.setAttribute('aria-valuetext', spoken); el.setAttribute('aria-valuenow', String(db)); }
      },
    });
    r.current = rr;
    return () => { rr.dispose(); r.current = null; };
    // the renderer is made once; later changes go through update()
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { r.current?.update({ view: current, palette, performance, label }); }, [current, palette, performance, label]);
  useEffect(() => { r.current?.setLive(live); }, [live]);

  const toggle = views.length > 1;
  return (
    <div className={['output-scope', className].filter(Boolean).join(' ')} style={style} role="group" aria-label={label}
      data-view={current} data-performance={performance ? 'on' : undefined}>
      <div className="output-scope-screen" style={{ height: h }}>
        <canvas ref={canvas} role="img" aria-label={`${label}: ${VIEW_SPOKEN[current]}${live ? '' : ', idle'}`} />
        {caption ? <span className="output-scope-caption" aria-hidden="true">{caption}</span> : null}
      </div>
      {resizable ? (
        <div className="output-scope-grip" role="separator" aria-orientation="horizontal" tabIndex={0}
          aria-label={`${label} height`} aria-valuemin={minHeight} aria-valuemax={maxHeight} aria-valuenow={h}
          onPointerDown={(e) => { captureDrag(e); drag.current = { y: e.clientY, h }; }}
          onPointerMove={(e) => { const d = drag.current; if (d) setH(Math.max(minHeight, Math.min(maxHeight, d.h + e.clientY - d.y))); }}
          onPointerUp={(e) => { const d = drag.current; drag.current = null; if (d) keepH(d.h + e.clientY - d.y); }}
          onPointerCancel={() => { drag.current = null; }}
          onDoubleClick={() => keepH(height)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 40 : 10;
            if (e.key === 'ArrowDown') { e.preventDefault(); keepH(h + step); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); keepH(h - step); }
            else if (e.key === 'Home') { e.preventDefault(); keepH(minHeight); }
            else if (e.key === 'End') { e.preventDefault(); keepH(maxHeight); }
          }} />
      ) : null}
      {(
        <div className="output-scope-foot" data-quiet={toggle || readout ? undefined : ''}>
          {toggle ? <Segmented label={`${label} view`} value={current} options={views.map((v) => ({ value: v, label: VIEW_LABEL[v] }))} onChange={choose} /> : null}
          <span ref={meter} className="output-scope-readout" role="meter" aria-label={`${label} level`} aria-valuemin={-100} aria-valuemax={0}
            aria-valuenow={-100} aria-valuetext="silent" data-quiet={readout ? undefined : ''}>
            <span ref={text} aria-hidden="true">silent</span>
          </span>
        </div>
      )}
    </div>
  );
}
