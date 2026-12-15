// Audio stats (new in maia-ui, in the style of merope @ snapshot/flow-engine (df1621e)): measured numbers about a web audio page, from the visitor's own browser. No UI here (the readout is
// components/AudioStats.tsx). New in maia-ui. Brand-neutral: the app says which downloads are its engine and sounds,
// and hands in readers for voices, engines, worklets and loudness when it has them.
//
// Honest by construction: every reading is measured here or comes from a browser API, or it is null and shown as
// "not shown in this browser". Estimates carry `estimate: true`. Nothing is invented.
//
// Cheap: one requestAnimationFrame timestamp per frame (frame rate), a render-capacity listener where the browser has
// one, and the rest read only when snapshot() is called (the readout calls it at most twice a second, never while the
// tab is hidden). stop() ends all of it. Memory via measureUserAgentSpecificMemory() is read at most every 20 s.

import { watchOffline, uploadsSoFar, type OfflineOptions, type OfflineState } from '../offline';

export type TransferKind = 'page' | 'engine' | 'sounds';
export interface TransferSplit { page: number; engine: number; sounds: number; total: number; files: number; cached: number; opaque: number }

/** Bytes over the wire so far, split by kind. Cache hits (transferSize 0 with a body) count as cached; cross-origin
 * files without Timing-Allow-Origin report nothing and count as opaque. */
export function splitTransfers(
  entries: readonly { name: string; transferSize?: number; encodedBodySize?: number; decodedBodySize?: number }[],
  classify: (url: string) => TransferKind = () => 'page',
): TransferSplit {
  const out: TransferSplit = { page: 0, engine: 0, sounds: 0, total: 0, files: 0, cached: 0, opaque: 0 };
  for (const e of entries) {
    out.files++;
    const t = e.transferSize ?? 0;
    if (t === 0) { if ((e.decodedBodySize ?? 0) > 0 || (e.encodedBodySize ?? 0) > 0) out.cached++; else out.opaque++; continue; }
    out[classify(e.name)] += t;
    out.total += t;
  }
  return out;
}

/** A default sorter: audio files are sounds, worklets and wasm are engine, the rest is page. */
export function defaultClassify(url: string): TransferKind {
  const p = url.split(/[?#]/)[0].toLowerCase();
  if (/\.(wav|mp3|ogg|opus|flac|m4a|aac|webm)$/.test(p)) return 'sounds';
  if (/\.wasm$|worklet/.test(p)) return 'engine';
  return 'page';
}

/** Bytes a constant-bitrate stream would use over `seconds` (160 kbps is 20 000 bytes a second, 1.2 MB a minute). */
export const streamBytes = (seconds: number, kbps = 160) => Math.max(0, seconds) * kbps * 125;
/** One render quantum in ms. */
export const quantumMs = (frames: number, sampleRate: number) => (sampleRate > 0 ? (frames / sampleRate) * 1000 : null);

export const fmtBytes = (b: number | null | undefined) => b == null || !Number.isFinite(b) ? '–'
  : b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(b >= 1e7 ? 1 : 2)} MB` : b >= 1e3 ? `${Math.round(b / 1e3)} kB` : `${Math.round(b)} B`;
export const fmtMs = (v: number | null | undefined, digits = 0) => (v == null || !Number.isFinite(v) ? '–' : `${v.toFixed(digits)} ms`);
export const fmtPct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '–' : `${Math.round(v * 100)}%`);
export const fmtClock = (s: number) => { const t = Math.max(0, Math.floor(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

export type MemorySource = 'uasm' | 'heap' | 'none';
/** Which memory reading a page may use: the full one only when cross-origin isolated, else Chromium's heap figure. */
export function memorySource(env: { crossOriginIsolated?: boolean; hasUasm?: boolean; hasHeap?: boolean }): MemorySource {
  if (env.crossOriginIsolated && env.hasUasm) return 'uasm';
  if (env.hasHeap) return 'heap';
  return 'none';
}

/** Frames per second over the last second of rAF timestamps. */
export class FrameRate {
  private t: number[] = [];
  push(ms: number) { this.t.push(ms); while (this.t.length && ms - this.t[0] > 1000) this.t.shift(); }
  fps(): number | null { if (this.t.length < 2) return null; const span = this.t[this.t.length - 1] - this.t[0]; return span > 0 ? ((this.t.length - 1) * 1000) / span : null; }
  clear() { this.t = []; }
}

/** Dropouts from the audio clock: each second in which it lost more than `lossMs` against the wall clock counts one. */
export class ClockDropouts {
  count = 0;
  drift: number | null = null;
  private last: { wall: number; audio: number } | null = null;
  /** lossMs: how much a second may lose; warmS: audio seconds to skip at the start. */
  constructor(private lossMs = 5, private warmS = 1) {}
  push(wallS: number, audioS: number, running: boolean) {
    // Not yet sounding (or just resumed: the clock starts a moment after 'running'): start a fresh window.
    if (!running || audioS < this.warmS) { this.last = null; return; }
    if (!this.last) { this.last = { wall: wallS, audio: audioS }; return; }
    const dw = wallS - this.last.wall;
    if (dw < 1) return;
    this.drift = (audioS - this.last.audio) - dw;
    if (this.drift < -this.lossMs / 1000) this.count++;
    this.last = { wall: wallS, audio: audioS };
  }
}

/** Jitter of the output clock (getOutputTimestamp): how unevenly audio reaches the output, in ms. */
export class CallbackJitter {
  private gaps: number[] = [];
  private last: { c: number; p: number } | null = null;
  push(contextTime: number, performanceTime: number) {
    if (this.last && contextTime > this.last.c) {
      const d = Math.abs((performanceTime - this.last.p) - (contextTime - this.last.c) * 1000);
      // Over 200 ms is a broken timestamp (no real output device, a stalled tab), not timing: leave it out.
      if (d <= 200) { this.gaps.push(d); if (this.gaps.length > 20) this.gaps.shift(); }
    }
    this.last = { c: contextTime, p: performanceTime };
  }
  value(): number | null { return this.gaps.length < 3 ? null : this.gaps.reduce((a, b) => a + b, 0) / this.gaps.length; }
}

export interface AudioStatsSources {
  /** The audio context to watch (null until the press made one). */
  context?: () => BaseAudioContext | null;
  /** A node on the output, for time to first sound. */
  analyser?: () => AnalyserNode | null;
  voices?: () => number | null;
  engines?: () => number | null;
  worklets?: () => number | null;
  /** Short-term loudness in LUFS, where the page meters it. */
  lufs?: () => number | null;
  /** Sort downloads into page, engine and sounds. */
  classify?: (url: string) => TransferKind;
  /** The offline check (the service worker's asset list); false to leave "Ready offline" out. */
  offline?: OfflineOptions | false;
}

/** Audio fetched over the network since the press: sound files, or media elements loading. */
export function audioRequestsSince(entries: readonly { name: string; startTime: number; initiatorType?: string }[], since: number, classify: (u: string) => TransferKind): number {
  let n = 0;
  for (const e of entries) if (e.startTime >= since && (classify(e.name) === 'sounds' || e.initiatorType === 'audio' || e.initiatorType === 'video' || e.initiatorType === 'media')) n++;
  return n;
}

export interface AudioStatsSnapshot {
  downloads: TransferSplit;
  firstSoundMs: number | null;
  listenedS: number;
  audio: {
    load: number | null; peak: number | null; loadSource: 'capacity' | 'none';
    jitterMs: number | null; driftMs: number | null; dropouts: number; underruns: number | null;
    sampleRate: number | null; baseLatencyMs: number | null; outputLatencyMs: number | null;
    quantumFrames: number; quantumMs: number | null; format: string; channels: number | null; maxChannels: number | null;
    state: string | null; device: string | null; worklets: number | null; lufs: number | null;
  };
  fps: number | null;
  voices: number | null;
  engines: number | null;
  memory: { bytes: number | null; source: MemorySource };
  cores: number | null;
  isolated: boolean;
  status: {
    offline: OfflineState;
    /** Audio requests over the network since the press (null before a press). */
    audioRequests: number | null;
    /** Requests that sent a body since load (null when the counter isn't installed). */
    uploads: number | null;
  };
}

type RC = EventTarget & { start(o: { updateInterval: number }): void; stop(): void };
type Ctx = BaseAudioContext & { baseLatency?: number; outputLatency?: number; renderQuantumSize?: number; renderCapacity?: RC;
  getOutputTimestamp?: () => { contextTime?: number; performanceTime?: number }; sinkId?: string | { type: string };
  playbackStats?: Record<string, unknown>; playoutStats?: Record<string, unknown> };

export class AudioStatsCollector {
  private frames = new FrameRate();
  private drops = new ClockDropouts();
  private jitter = new CallbackJitter();
  private raf = 0;
  private running = false;
  private pressAt: number | null = null;
  private firstSound: number | null = null;
  private playStart: number | null = null;
  private listened = 0;
  private cap: { ctx: Ctx; stop: () => void; load: number | null; peak: number | null } | null = null;
  private mem: { bytes: number | null; at: number; busy: boolean } = { bytes: null, at: -Infinity, busy: false };
  private device: { ctx: Ctx; label: string | null } | null = null;
  private buf: Float32Array<ArrayBuffer> | null = null;
  private offline: OfflineState = { kind: 'none' };
  private unwatch: (() => void) | null = null;

  constructor(private src: AudioStatsSources = {}) {}

  /** The press that starts sound: time to first sound counts from here. */
  markPress(at = performance.now()) { this.pressAt = at; this.firstSound = null; this.playStart ??= at; this.watchFirstSound(); }
  /** Sound stopped (pause): listening time stops counting. */
  markStop(at = performance.now()) { if (this.playStart != null) this.listened += (at - this.playStart) / 1000; this.playStart = null; }

  start() {
    if (this.running || typeof requestAnimationFrame !== 'function') return;
    this.running = true;
    const tick = (t: number) => { this.frames.push(t); if (this.running) this.raf = requestAnimationFrame(tick); };
    this.raf = requestAnimationFrame(tick);
    if (this.src.offline !== false) this.unwatch = watchOffline((s) => { this.offline = s; }, this.src.offline ?? {});
  }
  stop() {
    this.running = false; cancelAnimationFrame(this.raf); this.frames.clear();
    this.unwatch?.(); this.unwatch = null;
    this.cap?.stop(); this.cap = null;
  }

  private watchFirstSound() {
    const t0 = this.pressAt;
    const look = () => {
      if (this.pressAt !== t0 || this.firstSound != null || t0 == null) return;
      const a = this.src.analyser?.();
      if (a) {
        this.buf ??= new Float32Array(a.fftSize);
        if (this.buf.length !== a.fftSize) this.buf = new Float32Array(a.fftSize);
        a.getFloatTimeDomainData(this.buf);
        let peak = 0; for (let i = 0; i < this.buf.length; i++) peak = Math.max(peak, Math.abs(this.buf[i]));
        if (peak > 1e-4) { this.firstSound = performance.now() - t0; return; }
      }
      if (performance.now() - t0 < 15000) requestAnimationFrame(look);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(look);
  }

  private capacity(ctx: Ctx) {
    if (this.cap?.ctx === ctx || !ctx.renderCapacity?.start) return;
    this.cap?.stop();
    const rc = ctx.renderCapacity;
    const c = { ctx, load: null as number | null, peak: null as number | null, stop: () => {} };
    const on = (e: Event) => { const x = e as unknown as { averageLoad: number; peakLoad: number }; c.load = x.averageLoad; c.peak = x.peakLoad; };
    rc.addEventListener('update', on);
    try { rc.start({ updateInterval: 1 }); c.stop = () => { try { rc.stop(); } catch { /* gone */ } rc.removeEventListener('update', on); }; this.cap = c; }
    catch { rc.removeEventListener('update', on); }
  }

  private readMemory(): AudioStatsSnapshot['memory'] {
    const p = performance as Performance & { measureUserAgentSpecificMemory?: () => Promise<{ bytes: number }>; memory?: { usedJSHeapSize: number } };
    const source = memorySource({ crossOriginIsolated: globalThis.crossOriginIsolated === true, hasUasm: typeof p.measureUserAgentSpecificMemory === 'function', hasHeap: !!p.memory });
    if (source === 'heap') return { bytes: p.memory!.usedJSHeapSize, source };
    if (source === 'uasm') {
      const now = performance.now();
      if (!this.mem.busy && now - this.mem.at > 20000) {
        this.mem.busy = true; this.mem.at = now;
        p.measureUserAgentSpecificMemory!().then((r) => { this.mem.bytes = r.bytes; }).catch(() => {}).finally(() => { this.mem.busy = false; });
      }
      return { bytes: this.mem.bytes, source };
    }
    return { bytes: null, source };
  }

  private readDevice(ctx: Ctx): string | null {
    if (this.device?.ctx === ctx) return this.device.label;
    const d = { ctx, label: null as string | null };
    this.device = d;
    // Labels are only filled in when the page already has permission; this never asks for it.
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    const sink = typeof ctx.sinkId === 'string' && ctx.sinkId ? ctx.sinkId : 'default';
    md?.enumerateDevices?.().then((list) => {
      const out = list.find((x) => x.kind === 'audiooutput' && x.deviceId === sink) ?? list.find((x) => x.kind === 'audiooutput');
      d.label = out?.label || null;
    }).catch(() => {});
    return d.label;
  }

  snapshot(): AudioStatsSnapshot {
    const now = performance.now();
    const ctx = (this.src.context?.() ?? null) as Ctx | null;
    let dropouts = this.drops.count, underruns: number | null = null;
    if (ctx) {
      this.capacity(ctx);
      const running = ctx.state === 'running';
      this.drops.push(now / 1000, ctx.currentTime, running);
      dropouts = this.drops.count;
      const ts = ctx.getOutputTimestamp?.();
      if (running && ts?.contextTime != null && ts.performanceTime != null) this.jitter.push(ts.contextTime, ts.performanceTime);
      const st = ctx.playbackStats ?? ctx.playoutStats;
      for (const k of ['underrunEvents', 'fallbackFramesEvents', 'glitchEvents']) if (st && typeof st[k] === 'number') { underruns = st[k] as number; break; }
    }
    const entries = typeof performance.getEntriesByType === 'function'
      ? [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as PerformanceResourceTiming[] : [];
    const sr = ctx?.sampleRate ?? null;
    const q = ctx?.renderQuantumSize ?? 128;
    const read = <T,>(f?: () => T | null) => { try { return f?.() ?? null; } catch { return null; } };
    const dest = ctx?.destination;
    return {
      downloads: splitTransfers(entries, this.src.classify ?? defaultClassify),
      firstSoundMs: this.firstSound,
      listenedS: this.listened + (this.playStart != null ? (now - this.playStart) / 1000 : 0),
      audio: {
        load: this.cap?.ctx === ctx ? this.cap.load : null, peak: this.cap?.ctx === ctx ? this.cap.peak : null,
        loadSource: this.cap?.ctx === ctx ? 'capacity' : 'none',
        jitterMs: this.jitter.value(), driftMs: this.drops.drift == null ? null : this.drops.drift * 1000, dropouts, underruns,
        sampleRate: sr, baseLatencyMs: ctx?.baseLatency != null ? ctx.baseLatency * 1000 : null,
        outputLatencyMs: ctx?.outputLatency ? ctx.outputLatency * 1000 : null,
        quantumFrames: q, quantumMs: sr ? quantumMs(q, sr) : null, format: '32-bit float',
        channels: dest?.channelCount ?? null, maxChannels: dest?.maxChannelCount ?? null,
        state: ctx?.state ?? null, device: ctx ? this.readDevice(ctx) : null,
        worklets: read(this.src.worklets), lufs: read(this.src.lufs),
      },
      fps: this.frames.fps(),
      voices: read(this.src.voices),
      engines: read(this.src.engines),
      memory: this.readMemory(),
      cores: typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : null,
      isolated: globalThis.crossOriginIsolated === true,
      status: {
        offline: this.offline,
        audioRequests: this.pressAt == null ? null : audioRequestsSince(entries, this.pressAt, this.src.classify ?? defaultClassify),
        uploads: uploadsSoFar(),
      },
    };
  }
}

// ---------- rows for a readout (pure, so any UI can draw them) ----------

export interface StatRow { key: string; label: string; value: string; hint?: string; group: 'sound' | 'audio' | 'page' | 'device' }

const or = (v: string | null | undefined, fallback = 'not shown in this browser') => (v == null || v === '' ? fallback : v);

/** The simple view: four numbers anyone can read. */
export function simpleRows(s: AudioStatsSnapshot): StatRow[] {
  return [
    { key: 'downloaded', group: 'page', label: 'Downloaded', value: `${fmtBytes(s.downloads.total)}${s.downloads.cached ? ` (+${s.downloads.cached} cached)` : ''}`, hint: 'Everything this page has fetched so far, over the wire (Resource Timing)' },
    { key: 'first', group: 'sound', label: 'First sound', value: s.firstSoundMs == null ? '–' : fmtMs(s.firstSoundMs), hint: 'From your press to the first audio at the output' },
    s.audio.load != null
      ? { key: 'load', group: 'audio', label: 'Audio load', value: fmtPct(s.audio.load), hint: 'The browser’s own render-capacity figure' }
      : { key: 'drops', group: 'audio', label: 'Dropouts', value: String(s.audio.dropouts + (s.audio.underruns ?? 0)), hint: 'Seconds where the audio clock fell behind' },
    { key: 'fps', group: 'page', label: 'Frame rate', value: s.fps == null ? '–' : `${Math.round(s.fps)} fps` },
  ];
}

/** The full power-user view, grouped. */
export function fullRows(s: AudioStatsSnapshot, o: { kbps?: number } = {}): StatRow[] {
  const a = s.audio, d = s.downloads, kbps = o.kbps ?? 160;
  const mem = s.memory.bytes == null ? (s.memory.source === 'uasm' ? 'measuring…' : 'not shown in this browser')
    : `${fmtBytes(s.memory.bytes)}${s.memory.source === 'heap' ? ' (JS heap, approximate)' : ''}`;
  const rows: StatRow[] = [
    { key: 'first', group: 'sound', label: 'Time to first sound', value: s.firstSoundMs == null ? '–' : fmtMs(s.firstSoundMs), hint: 'From your press to the first non-silent output sample' },
    { key: 'voices', group: 'sound', label: 'Voices · engines', value: `${s.voices ?? 'not reported'} · ${s.engines ?? 'not reported'}` },
    { key: 'lufs', group: 'sound', label: 'Loudness', value: a.lufs == null ? 'no meter on this page' : `${Number.isFinite(a.lufs) ? a.lufs.toFixed(1) : '–∞'} LUFS short-term` },
    { key: 'compare', group: 'sound', label: `vs a ${kbps} kbps stream`, value: `${fmtBytes(streamBytes(s.listenedS, kbps))} in ${fmtClock(s.listenedS)} · this page: ${fmtBytes(d.total)} in all`, hint: `A ${kbps} kbps stream uses about ${fmtBytes(streamBytes(60, kbps))} a minute` },
    { key: 'load', group: 'audio', label: 'Audio load', value: a.load != null ? `${fmtPct(a.load)} avg · ${fmtPct(a.peak)} peak` : a.jitterMs != null ? `not reported here · output clock jitter ≈ ${fmtMs(a.jitterMs, 1)} (estimate)` : 'not shown in this browser', hint: a.load != null ? 'AudioContext.renderCapacity' : 'Estimated from the output clock (getOutputTimestamp); the browser gives no load figure' },
    { key: 'drops', group: 'audio', label: 'Dropouts', value: `${a.dropouts}${a.underruns != null ? ` · ${a.underruns} underruns` : ''}${a.driftMs != null ? ` · drift ${a.driftMs.toFixed(1)} ms/s` : ''}` },
    { key: 'rate', group: 'audio', label: 'Sample rate', value: a.sampleRate == null ? '–' : `${(a.sampleRate / 1000).toFixed(a.sampleRate % 1000 ? 1 : 0)} kHz` },
    { key: 'latency', group: 'audio', label: 'Latency base · output', value: `${fmtMs(a.baseLatencyMs, 1)} · ${a.outputLatencyMs == null ? 'not reported' : fmtMs(a.outputLatencyMs, 1)}` },
    { key: 'quantum', group: 'audio', label: 'Render quantum', value: `${a.quantumFrames} frames${a.quantumMs != null ? ` · ${a.quantumMs.toFixed(2)} ms` : ''}` },
    { key: 'format', group: 'audio', label: 'Processing', value: `${a.format}${a.channels != null ? ` · ${a.channels} ch out${a.maxChannels ? ` (device ${a.maxChannels})` : ''}` : ''}` },
    { key: 'state', group: 'audio', label: 'Context · worklets', value: `${a.state ?? '–'} · ${a.worklets == null ? 'worklets not reported' : `${a.worklets} worklet${a.worklets === 1 ? '' : 's'}`}` },
    { key: 'device', group: 'audio', label: 'Output device', value: or(a.device, 'not shown (no permission asked)') },
    { key: 'downloads', group: 'page', label: 'Downloaded', value: `${fmtBytes(d.total)} · page ${fmtBytes(d.page)} · engine ${fmtBytes(d.engine)} · sounds ${fmtBytes(d.sounds)}${d.cached ? ` · ${d.cached} files from cache` : ''}`, hint: `${d.files} files${d.cached ? `, ${d.cached} from cache` : ''}${d.opaque ? `, ${d.opaque} not reported` : ''}` },
    { key: 'fps', group: 'page', label: 'Frame rate', value: s.fps == null ? '–' : `${Math.round(s.fps)} fps` },
    { key: 'memory', group: 'device', label: 'Memory', value: mem },
    { key: 'cores', group: 'device', label: 'Logical cores', value: s.cores == null ? 'not shown in this browser' : String(s.cores) },
    { key: 'isolated', group: 'device', label: 'Cross-origin isolated', value: s.isolated ? 'yes' : 'no' },
  ];
  return rows;
}

export interface StatusLine { key: 'offline' | 'local' | 'uploads'; text: string; hint: string; tone: 'ok' | 'pending' }

/** Live status lines, each only when it is measured true (or, for offline, while saving). */
export function statusLines(s: AudioStatsSnapshot): StatusLine[] {
  const out: StatusLine[] = [];
  const o = s.status.offline;
  if (o.kind === 'ready') out.push({ key: 'offline', tone: 'ok', text: 'Ready offline', hint: `A service worker controls this page and all ${o.total} files it needs are cached` });
  else if (o.kind === 'saving') out.push({ key: 'offline', tone: 'pending', text: `Saving for offline… ${o.cached}/${o.total}`, hint: 'The service worker is caching what this page needs' });
  if (s.status.audioRequests === 0 && s.audio.state === 'running') out.push({ key: 'local', tone: 'ok', text: 'Running on this device', hint: 'No audio fetched over the network since you pressed play (Resource Timing)' });
  if (s.status.uploads === 0) out.push({ key: 'uploads', tone: 'ok', text: 'Nothing uploaded', hint: 'No request with a body has left this page since it loaded (fetch, XHR and beacons counted)' });
  return out;
}

/** The one-line strip. */
export function statsStrip(s: AudioStatsSnapshot): string {
  return simpleRows(s).map((r) => `${r.label.toLowerCase()} ${r.value}`).join(' · ');
}
