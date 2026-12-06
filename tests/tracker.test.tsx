// maia-ui tests for the tracker pieces: TrackerGrid, MacroGraph, ClipLanes, SongMap. Markup contracts (roles, names,
// states a screen reader or keyboard depends on) and the pure helpers.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const root = join(import.meta.dir, '..');

const FIELDS = [{ id: 'note', label: 'Note', width: 3 }, { id: 'inst', label: 'Instrument', width: 2 }, { id: 'fx', label: 'Effect', width: 3 }];
const COLS = [{ id: 'p1', label: 'Pulse 1' }, { id: 'tri', label: 'Triangle', muted: true }];
const cell = (r: number, c: number) => (r === 0 && c === 0 ? ['C-4', '01', '037'] : ['---', '..', '...']);

describe('TrackerGrid', () => {
  test('is one focusable grid naming the cursor field with aria-activedescendant', () => {
    const out = html(<ui.TrackerGrid label="Pattern 00" columns={COLS} fields={FIELDS} rows={4} cell={cell} cursor={{ row: 0, col: 0, field: 2 }} />);
    expect(out).toContain('role="grid"');
    expect(out).toContain('aria-label="Pattern 00"');
    expect(out).toContain('tabindex="0"');
    const active = /aria-activedescendant="([^"]+)"/.exec(out)?.[1];
    expect(active).toBeTruthy();
    expect(out).toMatch(new RegExp(`id="${active}"[^>]*role="gridcell"[^>]*data-cursor="true"`));
    expect(out.match(/role="row"/g)?.length).toBe(5);
    expect(out.match(/role="gridcell"/g)?.length).toBe(4 * 2 * 3);
    expect(out).toContain('aria-rowcount="5"');
  });

  test('fields read their text, or "empty"; rows carry beat accents and the playhead', () => {
    const out = html(<ui.TrackerGrid label="P" columns={COLS} fields={FIELDS} rows={17} cell={cell} cursor={{ row: 0, col: 0, field: 0 }} playRow={2} />);
    expect(out).toContain('aria-label="Pulse 1 Note C-4"');
    expect(out).toContain('aria-label="Triangle Note empty"');
    expect(out).toMatch(/data-row="2" data-play="true"[^>]*aria-current="true"/);
    expect(out).toMatch(/data-row="4"[^>]*data-accent="1"/);
    expect(out).toMatch(/data-row="16"[^>]*data-accent="2"/);
    expect(out).toContain('>00<');
    expect(out).toContain('>10<');
    expect(out).toContain('data-muted="true"');
  });

  test('selection marks the selected columns on the selected rows; edit mode and header slot show', () => {
    const out = html(<ui.TrackerGrid label="P" columns={COLS} fields={FIELDS} rows={4} cell={cell} cursor={{ row: 0, col: 0, field: 0 }}
      selection={{ row0: 2, row1: 1, col0: 1, col1: 0 }} editing header={(c) => <b>h{c}</b>} rowLabel={(r) => `r${r}`} />);
    expect(out.match(/aria-selected="true"/g)?.length).toBe(2 * 2 * 3);
    expect(out).toContain('data-editing="true"');
    expect(out).toContain('<b>h1</b>');
    expect(out).toContain('>r3<');
  });

  test('isEmptyField treats dots and dashes as empty, a key off as not', () => {
    expect(ui.isEmptyField('---')).toBe(true);
    expect(ui.isEmptyField('..')).toBe(true);
    expect(ui.isEmptyField('===')).toBe(false);
    expect(ui.isEmptyField('C-4')).toBe(false);
  });
});

describe('MacroGraph', () => {
  test('a slider per step with integer values, loop and release named, one tab stop', () => {
    const out = html(<ui.MacroGraph label="Volume" values={[15, 12, 8, 4]} min={0} max={15} loop={1} release={3} onChange={() => {}} playStep={2} />);
    expect(out).toContain('aria-label="Volume"');
    expect(out.match(/role="slider"/g)?.length).toBe(4);
    expect(out.match(/tabindex="0"/g)?.length).toBe(1);
    expect(out).toContain('aria-label="Step 2, loop"');
    expect(out).toContain('aria-label="Step 4, release"');
    expect(out).toContain('aria-valuenow="8"');
    expect(out).toContain('aria-valuemax="15"');
    expect(out).toContain('Loop from 2');
    expect(out).toContain('Release at 4');
    expect(out).toMatch(/data-now="true"/);
  });

  test('read-only without onChange; bipolar draws a zero line', () => {
    const out = html(<ui.MacroGraph label="Arp" values={[0, 4, 7]} min={-12} max={12} bipolar />);
    expect(out).toContain('data-readonly="true"');
    expect(out).toContain('class="macro-zero"');
    expect(out).toContain('No loop');
  });

  test('strokeSteps fills a stroke with rounded, clamped integers', () => {
    expect(ui.strokeSteps([0, 0, 0, 0, 0], 0, 0, 4, 8, 0, 15)).toEqual([0, 2, 4, 6, 8]);
    expect(ui.strokeSteps([0, 0], 1, 99, 1, 99, 0, 15)).toEqual([0, 15]);
    expect(ui.strokeSteps([0, 0, 0], 2, -3, 0, -12, -12, 12)).toEqual([-12, -7, -3]);
  });
});

describe('ClipLanes', () => {
  const lanes = [{ id: 'a', label: 'Pulse 1' }, { id: 'b', label: 'Noise', muted: true }];
  const clips = [
    { id: 'c1', lane: 0, start: 0, length: 128, label: '00', repeatEvery: 64, notes: [{ t: 0, len: 4, pitch: 60 }, { t: 8, len: 4, pitch: 67 }], selected: true },
    { id: 'c2', lane: 1, start: 64, length: 64, label: '03', fx: [{ t: 0, v: 0.5 }] },
  ];

  test('clips are buttons with one tab stop, named with place, length and repeats', () => {
    const out = html(<ui.ClipLanes label="Arrangement" lanes={lanes} length={256} unitWidth={2} clips={clips} playhead={10}
      loop={{ start: 0, end: 64 }} ruler={[{ at: 0, label: '1' }, { at: 64, label: '5' }]} />);
    expect(out).toContain('aria-label="Arrangement"');
    expect(out.match(/class="cl-clip"/g)?.length).toBe(2);
    expect(out.match(/tabindex="0"/g)?.length).toBe(1);
    expect(out).toContain('aria-label="00, from 0 for 128, repeats 2 times"');
    expect(out).toContain('aria-pressed="true"');
    expect(out.match(/class="cl-note"/g)?.length).toBe(2);
    expect(out.match(/class="cl-seam"/g)?.length).toBe(1);
    expect(out).toContain('class="cl-fxbar"');
    expect(out).toContain('class="cl-playhead"');
    expect(out).toContain('translateX(20px)');
    expect(out).toContain('class="cl-loop"');
    expect(out).toContain('width:512px');
    expect(out).toContain('>5<');
  });

  test('snapUnit snaps to a step or a boundary function', () => {
    expect(ui.snapUnit(13, 4)).toBe(12);
    expect(ui.snapUnit(15, 4)).toBe(16);
    expect(ui.snapUnit(70, 1, (u) => Math.round(u / 64) * 64)).toBe(64);
  });
});

describe('SongMap', () => {
  test('is one slider over the song, with lane labels', () => {
    const out = html(<ui.SongMap label="Song" lanes={[{ label: 'P1', values: [0, 1, 0.5] }, { label: 'N', values: [1], muted: true }]} playhead={1} lens={{ start: 0, end: 2 }} />);
    expect(out).toContain('role="slider"');
    expect(out).toContain('aria-label="Song"');
    expect(out).toContain('aria-valuemax="2"');
    expect(out).toContain('aria-valuetext="Row 2 of 3, playing 2"');
    expect(out).toContain('>P1<');
    expect(out).toContain('<canvas');
  });
});

describe('layout', () => {
  test('TrackerBar groups the transport; TrackerStack spaces pieces; MacroGraph shows its label', () => {
    expect(html(<ui.TrackerBar label="Transport"><span>x</span></ui.TrackerBar>)).toBe('<div class="tracker-bar" role="group" aria-label="Transport"><span>x</span></div>');
    expect(html(<ui.TrackerStack><span /></ui.TrackerStack>)).toContain('class="tracker-stack"');
    expect(html(<ui.MacroGraph label="Duty" values={[1]} min={0} max={3} />)).toMatch(/class="macro-title" aria-hidden="true">Duty</);
    expect(html(<ui.MacroGraph label="Duty" values={[1]} min={0} max={3} showLabel={false} />)).not.toContain('macro-title');
    const css = readFileSync(join(root, 'src', 'styles', 'tracker.css'), 'utf8');
    expect(css).toMatch(/\.tracker-stack \{[^}]*gap: var\(--space-5\)/);
    expect(css).toMatch(/\.tracker-bar \{[^}]*align-items: center;[^}]*gap: var\(--space-3\) var\(--space-4\)/);
  });
});

test('the tracker styles are bundled and hold still under Reduce Motion', () => {
  expect(readFileSync(join(root, 'src', 'styles', 'index.css'), 'utf8')).toContain('@import "./tracker.css";');
  const css = readFileSync(join(root, 'src', 'styles', 'tracker.css'), 'utf8');
  expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*scroll-behavior: auto;/);
});
