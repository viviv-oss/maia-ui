// StepPads: lanes of uneven length, velocity, beat accents, size, the playhead and the one tab stop.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('StepPads', () => {
  test('the grid is as wide as the longest lane; a shorter lane is filled with off pads', () => {
    const out = html(<ui.StepPads label="P" onToggle={noop} lanes={[
      { id: 'a', label: 'Kick', steps: [1, 0, 0, 0, 0, 0] },
      { id: 'b', label: 'Snare', steps: [0, 1] },
    ]} />);
    expect(out).toContain('--pad-steps:6');
    expect(out.match(/class="step-pad"/g)?.length).toBe(12);
    expect(out).toContain('aria-label="Snare, step 6"');
    expect(out.match(/aria-pressed="false"/g)?.length).toBe(10);
  });

  test('each pad carries its velocity for the stylesheet; off pads are 0', () => {
    const out = html(<ui.StepPads label="P" lanes={[{ id: 'a', label: 'Hat', steps: [0.25, 0] }]} />);
    expect(out).toContain('--pad-level:0.25');
    expect(out).toContain('--pad-level:0');
    expect(out).toContain('data-on="true"');
  });

  test('beat sets which pads are accented; size sets the pad edge (28 px by default)', () => {
    const lanes = [{ id: 'a', label: 'Kick', steps: [0, 0, 0, 0, 0, 0] }];
    expect(html(<ui.StepPads label="P" lanes={lanes} beat={3} />).match(/data-beat="true"/g)?.length).toBe(2);
    expect(html(<ui.StepPads label="P" lanes={lanes} />)).toContain('--pad:28px');
    expect(html(<ui.StepPads label="P" lanes={lanes} size={20} />)).toContain('--pad:20px');
  });

  test('no playhead, no pad marked as now', () => {
    expect(html(<ui.StepPads label="P" lanes={[{ id: 'a', label: 'K', steps: [1, 0] }]} />)).not.toContain('data-now');
  });

  test('the first pad holds the one tab stop; every pad sits in a gridcell under its lane\'s rowheader', () => {
    const out = html(<ui.StepPads label="P" onToggle={noop} lanes={[{ id: 'a', label: 'Kick', steps: [0, 0] }, { id: 'b', label: 'Hat', steps: [0, 0] }]} />);
    expect(out).toMatch(/data-pad="0-0"[^>]*tabindex="0"/);
    expect(out.match(/tabindex="-1"/g)?.length).toBe(3);
    expect(out.match(/role="gridcell"/g)?.length).toBe(4);
    expect(out.match(/role="rowheader"/g)?.length).toBe(2);
    expect(out).toContain('type="button"');
  });

  test('with no lanes it draws an empty named grid', () => {
    const out = html(<ui.StepPads label="Empty" lanes={[]} />);
    expect(out).toContain('role="grid"');
    expect(out).toContain('aria-label="Empty"');
    expect(out).not.toContain('step-pad"');
  });
});
