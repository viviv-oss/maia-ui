// PianoRoll (new in maia-ui): the range, the keys, adding notes, and what a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { PianoRoll, addNoteAt, duplicateNotes, moveNotes, noteName, notesInBox, resizeNotes, rollKey, rollRange, rollRulerMarks } from '../../components/PianoRoll';

const n = { t: 1, len: 0.5, pitch: 60, vel: 0.8 };
const o = { snap: 0.25, length: 4 };
const k = (key: string, m: Partial<{ shiftKey: boolean; altKey: boolean }> = {}) => ({ key, shiftKey: false, altKey: false, ...m });

describe('PianoRoll', () => {
  test('the ruler numbers each bar, and each beat when asked', () => {
    expect(rollRulerMarks(8, 1, 4, false).map((m) => m.label)).toEqual(['1', '2']);
    expect(rollRulerMarks(4, 1, 4, true).map((m) => m.label)).toEqual(['1', '1.2', '1.3', '1.4']);
    expect(rollRulerMarks(6, 1, 4, false).map((m) => m.at)).toEqual([0, 4]);
    expect(rollRulerMarks(0, 1, 4, true)).toEqual([]);
    const html = renderToStaticMarkup(<PianoRoll label="r" notes={[]} length={8} ruler />);
    expect(html).toContain('pr-ruler');
    expect(renderToStaticMarkup(<PianoRoll label="r" notes={[]} length={8} />)).not.toContain('pr-ruler');
  });
  test('note names and the range', () => {
    expect(noteName(60)).toBe('C4');
    expect(noteName(70)).toBe('A♯4');
    expect(rollRange([{ pitch: 60 }])).toEqual([48, 72]);
    expect(rollRange([{ pitch: 40 }, { pitch: 90 }])).toEqual([36, 94]);
    expect(rollRange([{ pitch: 2 }])[0]).toBe(0);
  });
  test('keys move, transpose, resize, change velocity and delete', () => {
    expect(rollKey(k('ArrowRight'), n, o)).toMatchObject({ t: 1.25 });
    expect(rollKey(k('ArrowUp', { shiftKey: true }), n, o)).toMatchObject({ pitch: 72 });
    expect(rollKey(k('ArrowLeft', { shiftKey: true }), n, o)).toMatchObject({ len: 0.25 });
    expect(rollKey(k('ArrowLeft', { shiftKey: true }), { ...n, len: 0.25 }, o)).toMatchObject({ len: 0.25 });
    expect((rollKey(k('ArrowDown', { altKey: true }), n, o) as { vel: number }).vel).toBeCloseTo(0.7);
    expect(rollKey(k('Delete'), n, o)).toBe('delete');
    expect(rollKey(k('a'), n, o)).toBeNull();
    // never past the clip's end
    expect(rollKey(k('ArrowRight'), { ...n, t: 3.5 }, o)).toMatchObject({ t: 3.5 });
  });
  test('adding snaps to the grid and refuses a duplicate', () => {
    const a = addNoteAt([], 1.3, 64, o)!;
    expect(a).toEqual([{ t: 1.25, len: 0.25, pitch: 64, vel: 0.8 }]);
    expect(addNoteAt(a, 1.4, 64, o)).toBeNull();
  });
  test('a group of named note buttons, a velocity lane, draw mode marked', () => {
    const h = renderToStaticMarkup(<PianoRoll label="Clip" notes={[n]} length={4} draw scale={[0, 2, 4]} onChange={() => {}} />);
    expect(h).toContain('role="group"');
    expect(h).toContain('aria-label="C4, beat 2, 0.5 long, velocity 80%"');
    expect(h).toContain('class="pr-vel"');
    expect(h).toContain('data-draw="true"');
    expect(h).toContain('draw mode, click to add a note');
  });
  test('a selection moves and resizes as a group, stopped at the edges', () => {
    const two = [{ t: 0, len: 1, pitch: 60, vel: 0.8 }, { t: 3, len: 1, pitch: 64, vel: 0.8 }, { t: 1, len: 1, pitch: 50, vel: 0.8 }];
    const both = new Set([0, 1]);
    expect(moveNotes(two, both, 1, 2, 4).map((x) => [x.t, x.pitch])).toEqual([[0, 62], [3, 66], [1, 50]]);
    expect(moveNotes(two, both, -1, 0, 4).map((x) => x.t)).toEqual([0, 3, 1]);
    expect(moveNotes(two, new Set([0]), 2, 200, 4)[0]).toMatchObject({ t: 2, pitch: 127 });
    expect(resizeNotes(two, both, 5, { snap: 0.25, length: 4 }).map((x) => x.len)).toEqual([4, 1, 1]);
    expect(resizeNotes(two, both, -5, { snap: 0.25, length: 4 }).map((x) => x.len)).toEqual([0.25, 0.25, 1]);
  });
  test('duplicate puts the copies straight after the selection, on the snap', () => {
    const one = [{ t: 0, len: 0.25, pitch: 60, vel: 0.8 }];
    expect(duplicateNotes(one, new Set([0]), { snap: 1, length: 4 })).toEqual({ notes: [one[0]!, { ...one[0]!, t: 1 }], sel: [1] });
    expect(duplicateNotes(one, new Set([0]), { snap: 0.25, length: 4 })!.notes[1]).toMatchObject({ t: 0.25 });
    const pair = [{ t: 0, len: 1, pitch: 60, vel: 0.8 }, { t: 1, len: 1, pitch: 64, vel: 0.8 }];
    expect(duplicateNotes(pair, new Set([0, 1]), { snap: 0.25, length: 4 })!.notes.map((x) => x.t)).toEqual([0, 1, 2, 3]);
    // copies past the end are left out, and nothing to copy is null
    expect(duplicateNotes(pair, new Set([0, 1]), { snap: 0.25, length: 3 })!.sel).toEqual([2]);
    expect(duplicateNotes([{ t: 3, len: 1, pitch: 60, vel: 0.8 }], new Set([0]), { snap: 1, length: 4 })).toBeNull();
    expect(duplicateNotes(pair, new Set(), { snap: 1, length: 4 })).toBeNull();
  });
  test('a box picks every note it touches', () => {
    const three = [{ t: 0, len: 1, pitch: 60, vel: 0.8 }, { t: 2, len: 1, pitch: 64, vel: 0.8 }, { t: 2, len: 1, pitch: 80, vel: 0.8 }];
    expect(notesInBox(three, { t0: 2.5, t1: 0.5, p0: 70, p1: 58 })).toEqual([0, 1]);
    expect(notesInBox(three, { t0: 1, t1: 2, p0: 0, p1: 127 })).toEqual([]);
  });
  test('the keys are pressable only when there is something to play them', () => {
    expect(renderToStaticMarkup(<PianoRoll label="k" notes={[n]} length={4} onPreview={() => {}} />)).toContain('aria-label="Play C4"');
    expect(renderToStaticMarkup(<PianoRoll label="k" notes={[n]} length={4} />)).not.toContain('Play C4');
    expect(renderToStaticMarkup(<PianoRoll label="k" notes={[n]} length={4} />)).toContain('pr-lines');
  });
});
