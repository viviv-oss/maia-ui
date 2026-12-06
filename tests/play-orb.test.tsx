// PlayOrb and the audio stats (collector maths, rows, readout markup).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('PlayOrb', () => {
  test('a real button whose name follows the state', () => {
    const off = renderToStaticMarkup(<ui.PlayOrb playing={false} onToggle={() => {}} label={{ play: 'Play ozo fm', pause: 'Pause ozo fm' }} />);
    expect(off).toContain('<button type="button" class="play-orb-button" aria-label="Play ozo fm"');
    const on = renderToStaticMarkup(<ui.PlayOrb playing onToggle={() => {}} label={{ play: 'Play ozo fm', pause: 'Pause ozo fm' }} />);
    expect(on).toContain('aria-label="Pause ozo fm"');
    expect(on).toContain('is-playing');
  });
  test('never under 44 px, pulses only while stopped', () => {
    expect(renderToStaticMarkup(<ui.PlayOrb playing={false} onToggle={() => {}} size={20} />)).toContain('--orb-size:44px');
    expect(renderToStaticMarkup(<ui.PlayOrb playing={false} onToggle={() => {}} />)).toContain('is-pulsing');
    expect(renderToStaticMarkup(<ui.PlayOrb playing onToggle={() => {}} />)).not.toContain('is-pulsing');
  });
  test('skin and ring are hidden from assistive tech; the hint starts hidden', () => {
    const out = renderToStaticMarkup(<ui.PlayOrb playing={false} onToggle={() => {}} hint="Press play"><i className="stars" /></ui.PlayOrb>);
    expect(out).toContain('<span class="play-orb-skin" aria-hidden="true"><i class="stars"></i></span>');
    expect(out).toContain('class="play-orb-hint" aria-hidden="true"');
  });
  test('ring offset clamps', () => {
    expect(ui.orbRingOffset(0)).toBeCloseTo(2 * Math.PI * 47);
    expect(ui.orbRingOffset(1)).toBe(0);
    expect(ui.orbRingOffset(5)).toBe(0);
    expect(ui.orbRingOffset(NaN)).toBeCloseTo(2 * Math.PI * 47);
  });
  test('comfort settings stop the pulse in the stylesheet', () => {
    const css = readFileSync(join(import.meta.dir, '../src/styles/play-orb.css'), 'utf8');
    expect(css).toContain("[data-motion='reduce'], [data-calm='on'], [data-performance='on']) .play-orb .play-orb-button");
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toMatch(/--orb-pulse: 5s/);
  });
});

describe('audio stats maths', () => {
  test('downloads split by kind; cache hits and opaque files counted apart', () => {
    const s = ui.splitTransfers([
      { name: 'https://x/index.html', transferSize: 12000 },
      { name: 'https://x/fm-engine/fm.js', transferSize: 300000 },
      { name: 'https://x/a/kick.wav', transferSize: 50000 },
      { name: 'https://x/cached.css', transferSize: 0, decodedBodySize: 900 },
      { name: 'https://cdn/font.woff2', transferSize: 0 },
    ], (u) => (u.includes('fm-engine') ? 'engine' : ui.defaultClassify(u)));
    expect(s).toEqual({ page: 12000, engine: 300000, sounds: 50000, total: 362000, files: 5, cached: 1, opaque: 1 });
  });
  test('default sorter', () => {
    expect(ui.defaultClassify('/x/y.OGG?v=1')).toBe('sounds');
    expect(ui.defaultClassify('/x/balab.worklet.js')).toBe('engine');
    expect(ui.defaultClassify('/x/dsp.wasm')).toBe('engine');
    expect(ui.defaultClassify('/x/app.js')).toBe('page');
  });
  test('160 kbps is 1.2 MB a minute; a quantum at 48 kHz is 2.67 ms', () => {
    expect(ui.streamBytes(60)).toBe(1_200_000);
    expect(ui.streamBytes(-3)).toBe(0);
    expect(ui.quantumMs(128, 48000)!).toBeCloseTo(2.6667, 3);
    expect(ui.quantumMs(128, 0)).toBeNull();
  });
  test('memory source: the full reading only when cross-origin isolated', () => {
    expect(ui.memorySource({ crossOriginIsolated: true, hasUasm: true, hasHeap: true })).toBe('uasm');
    expect(ui.memorySource({ crossOriginIsolated: false, hasUasm: true, hasHeap: true })).toBe('heap');
    expect(ui.memorySource({})).toBe('none');
  });
  test('clock dropouts count seconds that lose more than 5 ms', () => {
    const d = new ui.ClockDropouts();
    d.push(0, 1, true); d.push(1, 2, true); d.push(2, 2.99, true); d.push(3, 3.99, true);
    expect(d.count).toBe(1);
    const w = new ui.ClockDropouts();
    w.push(0, 0, true); w.push(1, 0.2, true); w.push(2, 1.1, true);
    expect(w.count).toBe(0);
  });
  test('frame rate over the last second', () => {
    const f = new ui.FrameRate();
    for (let i = 0; i <= 60; i++) f.push(i * (1000 / 60));
    expect(Math.round(f.fps()!)).toBe(60);
  });
  test('formatting', () => {
    expect(ui.fmtBytes(1_200_000)).toBe('1.20 MB');
    expect(ui.fmtBytes(900)).toBe('900 B');
    expect(ui.fmtBytes(null)).toBe('–');
    expect(ui.fmtClock(75)).toBe('1:15');
  });
});

const SNAP: ui.AudioStatsSnapshot = {
  downloads: { page: 200_000, engine: 400_000, sounds: 0, total: 600_000, files: 12, cached: 0, opaque: 0 },
  firstSoundMs: 212, listenedS: 60,
  audio: { load: null, peak: null, loadSource: 'none', jitterMs: 0.8, driftMs: -0.1, dropouts: 0, underruns: null, sampleRate: 48000, baseLatencyMs: 10, outputLatencyMs: null,
    quantumFrames: 128, quantumMs: 2.667, format: '32-bit float', channels: 2, maxChannels: 2, state: 'running', device: null, worklets: 3, lufs: -14.2 },
  fps: 60, voices: 5, engines: 3, memory: { bytes: null, source: 'none' }, cores: 8, isolated: false,
  status: { offline: { kind: 'none' }, audioRequests: 0, uploads: 0 },
};

test('callback jitter leaves out broken timestamps', () => {
  const j = new ui.CallbackJitter();
  j.push(0, 0); j.push(0.5, 501); j.push(1, 1001); j.push(1.5, 4000); j.push(2, 4502);
  expect(j.value()).toBeCloseTo(1, 5);
});

describe('audio stats rows', () => {
  test('simple view: four numbers; dropouts stand in when there is no load figure', () => {
    const r = ui.simpleRows(SNAP);
    expect(r.map((x) => x.key)).toEqual(['downloaded', 'first', 'drops', 'fps']);
    expect(r[1].value).toBe('212 ms');
    expect(ui.simpleRows({ ...SNAP, downloads: { ...SNAP.downloads, cached: 4 } })[0].value).toBe('600 kB (+4 cached)');
    expect(ui.simpleRows({ ...SNAP, audio: { ...SNAP.audio, load: 0.12 } })[2]).toMatchObject({ key: 'load', value: '12%' });
  });
  test('full view: the audio facts, honest labels for what this browser does not show', () => {
    const r = Object.fromEntries(ui.fullRows(SNAP).map((x) => [x.key, x.value]));
    expect(r.rate).toBe('48 kHz');
    expect(r.quantum).toBe('128 frames · 2.67 ms');
    expect(r.format).toContain('32-bit float · 2 ch out');
    expect(r.load).toContain('(estimate)');
    expect(r.state).toBe('running · 3 worklets');
    expect(r.memory).toBe('not shown in this browser');
    expect(r.device).toBe('not shown (no permission asked)');
    expect(r.compare).toBe('1.20 MB in 1:00 · this page: 600 kB in all');
    expect(r.cores).toBe('8');
    expect(r.isolated).toBe('no');
    expect(r.lufs).toBe('-14.2 LUFS short-term');
  });
  test('heap memory is labelled approximate', () => {
    const r = ui.fullRows({ ...SNAP, memory: { bytes: 42_000_000, source: 'heap' } }).find((x) => x.key === 'memory')!;
    expect(r.value).toBe('42.0 MB (JS heap, approximate)');
  });
});

describe('AudioStatsReadout', () => {
  test('a strip button that controls the panel; hidden when inactive', () => {
    const c = new ui.AudioStatsCollector();
    const out = renderToStaticMarkup(<ui.AudioStatsReadout collector={c} />);
    expect(out).toContain('class="audio-stats-strip" aria-expanded="false"');
    expect(out).toContain('Under the hood');
    expect(renderToStaticMarkup(<ui.AudioStatsReadout collector={c} active={false} />)).toBe('');
  });
  test('opens to a panel with the Simple/Full switch', () => {
    const out = renderToStaticMarkup(<ui.AudioStatsReadout collector={new ui.AudioStatsCollector()} defaultOpen note="Nothing is streamed." />);
    expect(out).toContain('role="radiogroup" aria-label="Detail"');
    expect(out).toContain('Nothing is streamed.');
  });
});

describe('status lines', () => {
  test('each only when measured true', () => {
    expect(ui.statusLines(SNAP).map((l) => l.text)).toEqual(['Running on this device', 'Nothing uploaded']);
    expect(ui.statusLines({ ...SNAP, status: { offline: { kind: 'saving', cached: 3, total: 9 }, audioRequests: 2, uploads: 1 } }).map((l) => l.text)).toEqual(['Saving for offline… 3/9']);
    expect(ui.statusLines({ ...SNAP, status: { offline: { kind: 'ready', total: 9 }, audioRequests: null, uploads: null } }).map((l) => l.text)).toEqual(['Ready offline']);
    expect(ui.statusLines({ ...SNAP, audio: { ...SNAP.audio, state: 'suspended' } }).map((l) => l.key)).toEqual(['uploads']);
  });
  test('audio requests since the press: sound files and media only', () => {
    const e = [{ name: '/a/kick.wav', startTime: 50 }, { name: '/a/hat.wav', startTime: 500 }, { name: '/fm-engine/x.js', startTime: 600 }, { name: '/s', startTime: 700, initiatorType: 'audio' }];
    expect(ui.audioRequestsSince(e, 100, ui.defaultClassify)).toBe(2);
  });
});

describe('offline', () => {
  test('state: none without a controller or a list; saving until every file is cached', () => {
    expect(ui.offlineState(false, 5, 5)).toEqual({ kind: 'none' });
    expect(ui.offlineState(true, 0, 0)).toEqual({ kind: 'none' });
    expect(ui.offlineState(true, 3, 5)).toEqual({ kind: 'saving', cached: 3, total: 5 });
    expect(ui.offlineState(true, 5, 5)).toEqual({ kind: 'ready', total: 5 });
  });
  test('default asset list: the page and its same-origin files, no API calls', () => {
    const list = ui.pageAssets([
      { name: 'https://x.io/assets/a.js', initiatorType: 'script' }, { name: 'https://x.io/assets/a.js#h', initiatorType: 'script' },
      { name: 'https://cdn.io/f.woff2', initiatorType: 'css' }, { name: 'https://x.io/api/save', initiatorType: 'fetch' },
    ], 'https://x.io', 'https://x.io/#top');
    expect(list).toEqual(['https://x.io/', 'https://x.io/assets/a.js']);
  });
  test('no service worker here: none', async () => {
    expect(await ui.checkOffline()).toEqual({ kind: 'none' });
  });
  test('uploads: only requests with a body count', () => {
    expect(ui.sendsBody('POST', 'x')).toBe(true);
    expect(ui.sendsBody('GET', 'x')).toBe(false);
    expect(ui.sendsBody('post', null)).toBe(false);
    expect(ui.sendsBody(undefined, undefined)).toBe(false);
  });
  test('the badge shows nothing unless true', () => {
    expect(renderToStaticMarkup(<ui.OfflineBadge />)).toBe('');
    expect(renderToStaticMarkup(<ui.OfflineBadge state={{ kind: 'saving', cached: 2, total: 7 }} />)).toContain('Saving for offline… 2/7');
    expect(renderToStaticMarkup(<ui.OfflineBadge state={{ kind: 'saving', cached: 2, total: 7 }} showSaving={false} />)).toBe('');
    const ready = renderToStaticMarkup(<ui.OfflineBadge state={{ kind: 'ready', total: 7 }} explainer="Made on your device." />);
    expect(ready).toContain('Works offline');
    expect(ready).toContain('<button type="button" class="offline-badge-pill" aria-describedby=');
    expect(ready).toContain('role="tooltip"');
  });
});

describe('overlay', () => {
  test('a corner overlay', () => {
    const out = renderToStaticMarkup(<ui.AudioStatsReadout collector={new ui.AudioStatsCollector()} mode="overlay" corner="top-left" within="parent" />);
    expect(out).toContain('audio-stats is-overlay at-top-left in-parent');
  });
});
