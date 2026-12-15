// AudioStatsReadout: the remembered level, the strip and panel wiring (ids, names, chevron), and overlay placement.
// (The rows, status lines and first markup cases are in src/audio/play-orb/PlayOrb.test.tsx.)
import { afterEach, describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const collector = () => new ui.AudioStatsCollector();

describe('readStatsLevel', () => {
  const g = globalThis as { localStorage?: unknown };
  const had = 'localStorage' in g, before = g.localStorage;
  afterEach(() => { if (had) g.localStorage = before; else delete g.localStorage; });
  const store = (v: string | null) => { g.localStorage = { getItem: (k: string) => (k === 'maia-ui.audio-stats.level' ? v : null) }; };

  test('Full only when Full was saved; anything else is Simple', () => {
    store('full');
    expect(ui.readStatsLevel()).toBe('full');
    store('simple');
    expect(ui.readStatsLevel()).toBe('simple');
    store('nonsense');
    expect(ui.readStatsLevel()).toBe('simple');
    store(null);
    expect(ui.readStatsLevel()).toBe('simple');
  });

  test('no storage (or storage that throws) is Simple', () => {
    delete g.localStorage;
    expect(ui.readStatsLevel()).toBe('simple');
    g.localStorage = { getItem: () => { throw new Error('blocked'); } };
    expect(ui.readStatsLevel()).toBe('simple');
  });
});

describe('AudioStatsReadout', () => {
  test('closed: the strip says "reading…" before the first snapshot, shows +, and no panel is drawn', () => {
    const out = html(<ui.AudioStatsReadout collector={collector()} />);
    expect(out).toContain('reading…');
    expect(out).toContain('<span class="audio-stats-chev" aria-hidden="true">+</span>');
    expect(out).not.toContain('role="region"');
    expect(out).toContain('class="audio-stats"');
    expect(out).not.toContain('is-overlay');
  });

  test('open: the strip controls a region named by the title, and shows –', () => {
    const out = html(<ui.AudioStatsReadout collector={collector()} defaultOpen title="Measured here" />);
    const controls = out.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(out).toContain(`id="${controls}" class="audio-stats-panel" role="region" aria-label="Measured here"`);
    expect(out).toContain('aria-expanded="true"');
    expect(out).toContain('class="audio-stats is-open"');
    expect(out).toContain('>–</span>');
    expect(out).toContain('measured in this browser');
  });

  test('overlay defaults to the bottom-right corner of the screen; className is added', () => {
    const out = html(<ui.AudioStatsReadout collector={collector()} mode="overlay" className="mine" />);
    expect(out).toContain('class="audio-stats is-overlay at-bottom-right in-screen mine"');
  });
});
