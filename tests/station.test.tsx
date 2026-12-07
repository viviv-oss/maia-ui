// maia-ui tests for OnAirDot and StationCard: named states, the current station, link or button, the loop bar, motion.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('OnAirDot', () => {
  test('is named for screen readers by its state', () => {
    for (const s of ['live', 'synced', 'off'] as const) {
      const html = renderToStaticMarkup(<ui.OnAirDot state={s} />);
      expect(html).toContain('role="img"');
      expect(html).toContain(`aria-label="${ui.ON_AIR_WORDS[s]}"`);
      expect(html).toContain(`data-state="${s}"`);
      expect(html).not.toContain('on-air-words');
    }
  });
  test('a label replaces the words, and can show', () => {
    const html = renderToStaticMarkup(<ui.OnAirDot state="off" label="Off air: not broadcasting" showLabel />);
    expect(html).toContain('aria-label="Off air: not broadcasting"');
    expect(html).toContain('on-air-words');
  });
});

describe('StationCard', () => {
  test('an article named by its title, with its dot, line, now and a Tune in link', () => {
    const html = renderToStaticMarkup(<ui.StationCard title="Deep and dubby" line="Deep house, dub techno" state="synced" now="Dub techno · bar 3 of 48" href="/s/deep-and-dubby" />);
    expect(html).toMatch(/<article[^>]*aria-labelledby="([^"]+)"/);
    const id = /aria-labelledby="([^"]+)"/.exec(html)![1];
    expect(html).toContain(`<h3 id="${id}"`);
    expect(html).toContain('Deep house, dub techno');
    expect(html).toContain('Dub techno · bar 3 of 48');
    expect(html).toContain('href="/s/deep-and-dubby"');
    expect(html).toContain('aria-label="Tune in: Deep and dubby"');
    expect(html).toContain('Playing now');
  });
  test('a button with onTune, and the current station says Listening', () => {
    const btn = renderToStaticMarkup(<ui.StationCard title="Warp field" state="synced" onTune={() => {}} />);
    expect(btn).toContain('<button');
    expect(btn).not.toContain('aria-current');
    const cur = renderToStaticMarkup(<ui.StationCard title="Warp field" state="synced" onTune={() => {}} current />);
    expect(cur).toContain('aria-current="true"');
    expect(cur).toContain('is-current');
    expect(cur).toContain('Listening');
    expect(cur).toContain('aria-label="Listening to Warp field"');
  });
  test('the loop bar is a named progressbar with its words', () => {
    const html = renderToStaticMarkup(<ui.StationCard title="Hyper bloom" state="synced" progress={0.25} progressText="stop 2 of 4" href="/s/hyper-bloom" />);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="Hyper bloom: loop"');
    expect(html).toContain('aria-valuenow="25"');
    expect(html).toContain('aria-valuetext="stop 2 of 4"');
    expect(renderToStaticMarkup(<ui.StationCard title="X" state="off" href="/x" />)).not.toContain('progressbar');
  });
  test('off air shows its own words', () => {
    const html = renderToStaticMarkup(<ui.StationCard title="ozo live" state="off" stateLabel="Off air" href="/live/ozo-live" />);
    expect(html).toContain('data-state="off"');
    expect(html).toContain('aria-label="Off air"');
  });
});

describe('StationTile and StationGrid', () => {
  test('one link, named in one sentence, with its glyph, name, line and now', () => {
    const html = renderToStaticMarkup(<ui.StationTile title="Deep and dubby" glyph={<i className="g" />} line="Deep house, dub techno" state="synced" now="Dub techno · bar 3 of 48" href="/s/deep-and-dubby" />);
    expect(html.match(/<a /g)?.length).toBe(1);
    expect(html).toContain('href="/s/deep-and-dubby"');
    expect(html).toContain('aria-label="Tune in: Deep and dubby. Playing now: Dub techno · bar 3 of 48."');
    expect(html).toContain('station-tile-glyph');
    expect(html).toContain('Deep house, dub techno');
    expect(html).not.toContain('<button');
  });
  test('a button with onTune; the current one says Listening', () => {
    const b = renderToStaticMarkup(<ui.StationTile title="ozo live" state="live" onTune={() => {}} />);
    expect(b).toContain('<button type="button"');
    expect(b).toContain('aria-pressed="false"');
    expect(b).toContain('aria-label="Tune in: ozo live. On air."');
    const cur = renderToStaticMarkup(<ui.StationTile title="ozo live" state="off" stateLabel="Off air" href="/live/ozo-live" current />);
    expect(cur).toContain('aria-current="page"');
    expect(cur).toContain('Listening');
    expect(cur).toContain('aria-label="Listening to ozo live. Off air."');
  });
  test('the label helper', () => {
    expect(ui.stationTileLabel({ title: 'A', state: 'off' })).toBe('Tune in: A. Off air.');
    expect(ui.stationTileLabel({ title: 'A', state: 'synced', now: 'x', tuneLabel: 'Play' })).toBe('Play: A. Playing now: x.');
  });
  test('the grid is a named list, one item per tile', () => {
    const html = renderToStaticMarkup(<ui.StationGrid label="Stations"><ui.StationTile key="a" title="A" state="off" href="/a" /><ui.StationTile key="b" title="B" state="off" href="/b" /></ui.StationGrid>);
    expect(html).toContain('<div class="station-grid-box"><ul class="station-grid" aria-label="Stations">');
    expect(html.match(/<li>/g)?.length).toBe(2);
  });
});

describe('station.css', () => {
  const css = readFileSync(join(import.meta.dir, '../src/styles/station.css'), 'utf8');
  test('pulses stop under Reduce Motion and Performance mode', () => {
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('html[data-motion="reduce"] .on-air .on-air-dot, html[data-performance="on"] .on-air .on-air-dot { animation: none; }');
  });
  test('Tune in is 44 px on touch', () => {
    expect(css).toMatch(/pointer: coarse\) \{ \.station-card-act \.link-button, \.station-card-act button \{ min-height: 44px; \}/);
  });
  test('tiles: 2, 3 then 4 columns, 44 px targets, still under Reduce Motion and Performance mode', () => {
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(css).toMatch(/@container \(min-width: 960px\) \{ \.station-grid \{ grid-template-columns: repeat\(4/);
    expect(css).toContain('.station-grid-box { container-type: inline-size; width: 100%;');
    expect(css).toMatch(/\.station-tile \{[^}]*min-height: 44px/);
    expect(css).toContain('html[data-motion="reduce"] .station-tile, html[data-performance="on"] .station-tile { transition: none; }');
  });
  test('is in the stylesheet', () => {
    expect(readFileSync(join(import.meta.dir, '../src/styles/index.css'), 'utf8')).toContain('@import "./station.css";');
  });
});
