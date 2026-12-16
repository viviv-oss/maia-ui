// maia-ui tests for Sandbox: undo grouping, A/B flipping, and the words of the bar, the grip and the home spot.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const noop = () => {};

describe('History', () => {
  test('changes close together are one step; undo then redo comes back', () => {
    const h = new ui.History<number>(100, 600);
    h.record(0, 0); h.record(1, 100); h.record(2, 200); // one drag: one step back to 0
    h.record(3, 2000);
    expect(h.undo(4)).toBe(3);
    expect(h.undo(3)).toBe(0);
    expect(h.canUndo).toBe(false);
    expect(h.redo(0)).toBe(3);
    expect(h.canRedo).toBe(true);
  });
  test('a new change clears redo; the limit drops the oldest', () => {
    const h = new ui.History<number>(2, 0);
    h.record(1, 0); h.record(2, 10); h.record(3, 20);
    expect(h.undo(9)).toBe(3);
    h.record(5, 100);
    expect(h.canRedo).toBe(false);
    expect(h.undo(6)).toBe(5);
    expect(h.undo(5)).toBe(2);
    expect(h.undo(2)).toBeNull();
  });
});

describe('flipSnapshot', () => {
  test('the first flip starts B as a copy; later flips keep each side', () => {
    let s: ui.Snapshots<string> = { A: null, B: null };
    let r = ui.flipSnapshot(s, 'one', 'A', 'B');
    expect(r.show).toBe('one');
    s = r.slots;
    r = ui.flipSnapshot(s, 'two', 'B', 'A'); // B changed to two
    expect(r.show).toBe('one');
    r = ui.flipSnapshot(r.slots, 'one', 'A', 'B');
    expect(r.show).toBe('two');
  });
});

describe('Sandbox markup', () => {
  test('RemixBar names every action and greys Undo when there is none', () => {
    const out = renderToStaticMarkup(<ui.RemixBar onRemix={noop} onUndo={noop} onRedo={noop} canUndo={false} canRedo slot="A" onSlot={noop} onCopyLink={noop} onReset={noop} captions />);
    expect(out).toContain('role="toolbar"');
    for (const w of ['Remix', 'Undo', 'Redo', 'Link', 'Reset']) expect(out).toContain(w);
    expect(out).toMatch(/aria-label="Undo"[^>]*disabled|disabled[^>]*aria-label="Undo"/);
  });
  test('LockToggle says what it does', () => {
    expect(renderToStaticMarkup(<ui.LockToggle label="Zoom" locked onChange={noop} />)).toContain('aria-label="Unlock Zoom"');
    expect(renderToStaticMarkup(<ui.LockToggle label="Zoom" locked={false} onChange={noop} />)).toContain('aria-pressed="false"');
  });
  test('the grip and its home both name the control', () => {
    expect(renderToStaticMarkup(<ui.DragOutGrip label="Zoom" onOut={noop} within={() => null} />)).toContain('Put Zoom on the screen');
    const h = renderToStaticMarkup(<ui.WidgetHome label="Zoom" onReturn={noop} />);
    expect(h).toContain('is on the screen');
    expect(h).toContain('Bring back');
  });
});

describe('RemixBar size and the bar glyphs', () => {
  test("size='sm' makes every button small", () => {
    const out = renderToStaticMarkup(<ui.RemixBar onRemix={() => {}} onUndo={() => {}} onRedo={() => {}} canUndo canRedo slot="A" onSlot={() => {}} onCopyLink={() => {}} onReset={() => {}} size="sm" />);
    expect(out).toContain('data-size="sm"');
    expect(out.match(/btn-sm/g)?.length).toBe(5);
  });
  test('MusicIcon and FramesIcon draw', () => {
    expect(renderToStaticMarkup(<ui.MusicIcon size={14} />)).toContain('<svg');
    expect(renderToStaticMarkup(<ui.FramesIcon size={14} />)).toContain('<svg');
    expect(renderToStaticMarkup(<ui.ShareIcon size={14} />)).toContain('<svg');
    expect(renderToStaticMarkup(<ui.KeysIcon size={14} />)).toContain('<svg');
    expect(renderToStaticMarkup(<ui.ChevronDownIcon size={14} />)).toContain('<svg');
  });
});

describe('Select row never outgrows its box', () => {
  test('it wraps, and the row, label and pill may shrink', () => {
    const css = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/styles/extras.css'), 'utf8') as string;
    const block = (sel: string) => (new RegExp(`\\n${sel.replace(/[.>]/g, (c) => '\\' + c)} \\{([^}]*)\\}`).exec(css) ?? [])[1] ?? '';
    expect(block('.select-row')).toContain('flex-wrap: wrap;');
    expect(block('.select-row')).toContain('min-width: 0;');
    expect(block('.select-wrap')).toContain('min-width: 0;');
    expect(block('.select-wrap')).toContain('max-width: 100%;');
  });
});
