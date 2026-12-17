// PianoRoll (new in maia-ui, drawn in the hairline style of merope's prefs panes @ snapshot/flow-engine): a clip's
// notes on a pitch-by-time grid with a velocity lane under it, worked the way a DAW's MIDI editor is.
//
// Select mode: click a note to select it (Shift adds or removes), drag on empty space to box-select, drag a note to
// move the selection (its right edge to resize), double-click empty space to add a note, double-click a note to remove
// it. Draw mode (B): click or drag on empty space to draw, click a note to remove it.
// Keys, on the selection: arrows move by the snap (Up/Down a semitone, Shift+Up/Down an octave), Shift+Left/Right
// resize, Alt or Cmd+Up/Down change velocity, Cmd+D duplicates it straight after itself, Cmd+A selects all, Delete
// removes, Escape lets go. Plus and minus zoom.
// Zoom: pinch or Ctrl/Cmd+wheel for width, Alt+wheel for row height, kept under the pointer. The app owns the sizes
// and is told the factor through onZoom.
// The keys down the left play a pitch through onPreview, and the note under the pointer is named beside it.
// The app owns the notes. Brand-neutral.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { captureDrag } from '../../lib/dragLock';

export interface RollNote { t: number; len: number; pitch: number; vel: number }

export interface PianoRollProps {
  label: string;
  notes: readonly RollNote[];
  /** Clip length in units (beats). */
  length: number;
  /** Px per unit. Default 48. */
  unitWidth?: number;
  /** Px per semitone row. Default 12. */
  rowHeight?: number;
  /** Lowest and highest pitch shown; default fits the notes with room round them (two octaves at least). */
  range?: readonly [number, number];
  /** Units to snap to. Default 0.25. */
  snap?: number;
  /** Draw mode (B in most DAWs). */
  draw?: boolean;
  /** Note colour. */
  color?: string;
  playhead?: number | null;
  /** Pitch classes in the key (0 = C), tinted rows. */
  scale?: readonly number[];
  /** Units per beat line and per bar line. Default 1 and 4. */
  beat?: number;
  bar?: number;
  /** Show the velocity lane. Default true. */
  velocity?: boolean;
  /** Show a ruler along the top: a number at each bar, and each beat when there is room. Default false. */
  ruler?: boolean;
  onChange?: (notes: RollNote[]) => void;
  /** Asked to zoom by these factors (1 = no change), from a pinch, a modified wheel or the plus and minus keys. The app changes unitWidth and rowHeight. */
  onZoom?: (factor: { x: number; y: number }) => void;
  /** Asked to switch draw mode, by the B key. */
  onDrawChange?: (draw: boolean) => void;
  /** A pitch to sound (`on`) and let go: a key on the left was pressed, or a note was picked, drawn or moved to a new pitch. Left out, the keys are not pressable. */
  onPreview?: (pitch: number, on: boolean) => void;
}

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
/** C4 = 60. */
export const noteName = (p: number): string => `${NAMES[((p % 12) + 12) % 12]}${Math.floor(p / 12) - 1}`;
const BLACK = new Set([1, 3, 6, 8, 10]);

/** The pitch range to show: the notes with four semitones round them, at least `min` semitones, inside MIDI. */
export function rollRange(notes: readonly { pitch: number }[], min = 24): [number, number] {
  let lo = notes.length ? Math.min(...notes.map((n) => n.pitch)) - 4 : 60 - min / 2;
  let hi = notes.length ? Math.max(...notes.map((n) => n.pitch)) + 4 : 60 + min / 2;
  if (hi - lo < min) { const grow = min - (hi - lo); lo -= Math.floor(grow / 2); hi += Math.ceil(grow / 2); }
  lo = Math.max(0, lo); hi = Math.min(127, hi);
  return [lo, hi];
}

/** The ruler's marks for a clip: one at each bar, and one at each beat inside it when `beats` is set. Labels count from 1. */
export function rollRulerMarks(length: number, beat: number, bar: number, beats: boolean): { at: number; label: string; bar: boolean }[] {
  const out: { at: number; label: string; bar: boolean }[] = [];
  if (!(length > 0) || !(bar > 0) || !(beat > 0)) return out;
  const perBar = Math.max(1, Math.round(bar / beat));
  for (let b = 0; b * bar < length - 1e-9; b++) {
    out.push({ at: b * bar, label: String(b + 1), bar: true });
    if (!beats) continue;
    for (let k = 1; k < perBar && b * bar + k * beat < length - 1e-9; k++) out.push({ at: b * bar + k * beat, label: `${b + 1}.${k + 1}`, bar: false });
  }
  return out;
}

const snapTo = (u: number, s: number) => (s > 0 ? Math.round(u / s) * s : u);
const clampN = (n: RollNote, length: number): RollNote => {
  const len = Math.max(0.01, Math.min(n.len, length));
  return { t: Math.min(Math.max(0, n.t), Math.max(0, length - len)), len, pitch: Math.min(127, Math.max(0, Math.round(n.pitch))), vel: Math.min(1, Math.max(0.01, n.vel)) };
};

/** The note a key makes from a focused note, 'delete', or null when the key does nothing. */
export function rollKey(e: { key: string; shiftKey: boolean; altKey: boolean }, n: RollNote, o: { snap: number; length: number }): RollNote | 'delete' | null {
  const s = o.snap > 0 ? o.snap : 0.25;
  if (e.key === 'Delete' || e.key === 'Backspace') return 'delete';
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return clampN({ ...n, vel: Math.round((n.vel + (e.key === 'ArrowUp' ? 0.1 : -0.1)) * 100) / 100 }, o.length);
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return clampN({ ...n, pitch: n.pitch + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 12 : 1) }, o.length);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const d = e.key === 'ArrowRight' ? s : -s;
    return e.shiftKey ? clampN({ ...n, len: Math.max(s, n.len + d) }, o.length) : clampN({ ...n, t: n.t + d }, o.length);
  }
  return null;
}

/** A new note at a point (snapped), one snap long; null when one already starts there on that pitch. */
export function addNoteAt(notes: readonly RollNote[], t: number, pitch: number, o: { snap: number; length: number; vel?: number; len?: number }): RollNote[] | null {
  const at = Math.max(0, Math.min(o.length - (o.snap || 0.25), Math.floor(t / (o.snap || 0.25)) * (o.snap || 0.25)));
  if (notes.some((n) => n.pitch === pitch && Math.abs(n.t - at) < 1e-6)) return null;
  return [...notes, clampN({ t: at, len: o.len ?? (o.snap || 0.25), pitch, vel: o.vel ?? 0.8 }, o.length)];
}

/** The picked notes moved by `dt` units and `dp` semitones together, stopped as a group at the clip's edges and the MIDI range. */
export function moveNotes(notes: readonly RollNote[], sel: ReadonlySet<number>, dt: number, dp: number, length: number): RollNote[] {
  const picked = [...sel].map((i) => notes[i]).filter((n): n is RollNote => !!n);
  if (!picked.length) return [...notes];
  const minT = Math.min(...picked.map((n) => n.t)), maxEnd = Math.max(...picked.map((n) => n.t + n.len));
  const minP = Math.min(...picked.map((n) => n.pitch)), maxP = Math.max(...picked.map((n) => n.pitch));
  const t = Math.min(Math.max(dt, -minT), Math.max(-minT, length - maxEnd));
  const p = Math.min(Math.max(Math.round(dp), -minP), 127 - maxP);
  return notes.map((n, i) => (sel.has(i) ? { ...n, t: n.t + t, pitch: n.pitch + p } : n));
}

/** The picked notes made longer or shorter by `dlen`, never under one snap or past the clip's end. */
export function resizeNotes(notes: readonly RollNote[], sel: ReadonlySet<number>, dlen: number, o: { snap: number; length: number }): RollNote[] {
  const min = o.snap > 0 ? o.snap : 0.05;
  return notes.map((n, i) => (sel.has(i) ? { ...n, len: Math.max(min, Math.min(o.length - n.t, n.len + dlen)) } : n));
}

/**
 * The picked notes copied straight after themselves: the copies start where the selection ends, rounded up to the
 * snap, so one note on a quarter grid lands on the next beat. Copies that would start past the clip's end are left
 * out. Returns the new notes and the copies' indexes, or null when nothing could be copied.
 */
export function duplicateNotes(notes: readonly RollNote[], sel: ReadonlySet<number>, o: { snap: number; length: number }): { notes: RollNote[]; sel: number[] } | null {
  const idx = [...sel].filter((i) => notes[i]).sort((a, b) => a - b);
  if (!idx.length) return null;
  const s = o.snap > 0 ? o.snap : 0.25;
  const start = Math.min(...idx.map((i) => notes[i]!.t)), end = Math.max(...idx.map((i) => notes[i]!.t + notes[i]!.len));
  const offset = Math.max(s, Math.ceil((end - start) / s - 1e-9) * s);
  const out = [...notes];
  const made: number[] = [];
  for (const i of idx) {
    const n = notes[i]!;
    const t = n.t + offset;
    if (t >= o.length - 1e-9) continue;
    made.push(out.length);
    out.push({ ...n, t, len: Math.min(n.len, o.length - t) });
  }
  return made.length ? { notes: out, sel: made } : null;
}

/** The indexes of the notes a box touches: any part of the note inside the time span, on a pitch inside the pitch span. */
export function notesInBox(notes: readonly RollNote[], box: { t0: number; t1: number; p0: number; p1: number }): number[] {
  const t0 = Math.min(box.t0, box.t1), t1 = Math.max(box.t0, box.t1), p0 = Math.min(box.p0, box.p1), p1 = Math.max(box.p0, box.p1);
  const out: number[] = [];
  notes.forEach((n, i) => { if (n.t < t1 && n.t + n.len > t0 && n.pitch >= p0 && n.pitch <= p1) out.push(i); });
  return out;
}

type Drag =
  | { kind: 'move' | 'resize' | 'draw'; i: number; x0: number; y0: number; base: readonly RollNote[]; sel: ReadonlySet<number>; pitch: number }
  | { kind: 'vel'; top: number; height: number; work: RollNote[] }
  | { kind: 'box'; u0: number; p0: number; x0: number; y0: number; add: ReadonlySet<number>; moved: boolean };

const NONE: ReadonlySet<number> = new Set();
const clampZoom = (f: number) => Math.min(4, Math.max(0.25, f));

export function PianoRoll({
  label, notes, length, unitWidth = 48, rowHeight = 12, range, snap = 0.25, draw = false, color, playhead = null, scale,
  beat = 1, bar = 4, velocity = true, ruler = false, onChange, onZoom, onDrawChange, onPreview,
}: PianoRollProps) {
  const [lo, hi] = useMemo(() => range ?? rollRange(notes), [range, notes]);
  const rows = hi - lo + 1;
  const W = length * unitWidth, H = rows * rowHeight;
  const [sel, setSel] = useState<ReadonlySet<number>>(NONE);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [hover, setHover] = useState<{ pitch: number; x: number; y: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const sounding = useRef<number | null>(null);
  const s = snap > 0 ? snap : 0.25;

  /** Sound one pitch, letting go of the one before. `null` lets go. */
  const preview = (pitch: number | null) => {
    if (!onPreview) return;
    if (sounding.current !== null && sounding.current !== pitch) onPreview(sounding.current, false);
    if (pitch !== null && sounding.current !== pitch) onPreview(pitch, true);
    sounding.current = pitch;
  };
  useEffect(() => () => { if (sounding.current !== null) onPreview?.(sounding.current, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (e: { clientX: number; clientY: number }) => {
    const r = grid.current!.getBoundingClientRect();
    return { u: (e.clientX - r.left) / unitWidth, p: hi - Math.floor((e.clientY - r.top) / rowHeight), x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onGridDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.target !== grid.current) return;
    grid.current!.focus({ preventScroll: true });
    const { u, p } = at(e);
    if (!draw || !onChange) {
      captureDrag(e, { target: grid.current });
      drag.current = { kind: 'box', u0: u, p0: p, x0: e.clientX, y0: e.clientY, add: e.shiftKey ? sel : NONE, moved: false };
      return;
    }
    const next = addNoteAt(notes, u, p, { snap, length });
    if (!next) return;
    captureDrag(e, { target: grid.current });
    const i = next.length - 1;
    drag.current = { kind: 'draw', i, x0: e.clientX, y0: e.clientY, base: next, sel: new Set([i]), pitch: p };
    onChange(next);
    setSel(new Set([i]));
    preview(p);
  };
  const onGridDouble = (e: { clientX: number; clientY: number; target: unknown }) => {
    if (draw || e.target !== grid.current || !onChange) return;
    const { u, p } = at(e);
    const next = addNoteAt(notes, u, p, { snap, length });
    if (next) { onChange(next); setSel(new Set([next.length - 1])); }
  };
  const onNoteDown = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (draw && onChange) { onChange(notes.filter((_, j) => j !== i)); setSel(NONE); return; }
    if (e.shiftKey) {
      const next = new Set(sel);
      if (next.has(i)) next.delete(i); else next.add(i);
      setSel(next);
      return;
    }
    const picked = sel.has(i) ? sel : new Set([i]);
    setSel(picked);
    preview(notes[i]!.pitch);
    if (!onChange) return;
    const r = e.currentTarget.getBoundingClientRect();
    captureDrag(e, { target: grid.current });
    drag.current = { kind: e.clientX > r.right - 6 ? 'resize' : 'move', i, x0: e.clientX, y0: e.clientY, base: notes, sel: picked, pitch: notes[i]!.pitch };
  };
  const onNoteDouble = (i: number) => {
    if (draw || !onChange) return;
    onChange(notes.filter((_, j) => j !== i));
    setSel(NONE);
  };
  const velAt = (d: Extract<Drag, { kind: 'vel' }>, e: { clientX: number; clientY: number }, lane: HTMLElement) => {
    const r = lane.getBoundingClientRect();
    const u = (e.clientX - r.left) / unitWidth;
    // the note whose bar is nearest the pointer; one of the picked notes when any are picked there
    let i = -1, best = Infinity;
    d.work.forEach((n, j) => { const dist = Math.abs(n.t - u) - (sel.has(j) ? 1e-3 : 0); if (dist < best && dist < Math.max(0.5, s)) { best = dist; i = j; } });
    if (i < 0) return;
    const vel = Math.min(1, Math.max(0.01, 1 - (e.clientY - d.top) / d.height));
    d.work = d.work.map((n, j) => (j === i ? { ...n, vel } : n));
    onChange?.(d.work);
  };
  const onVelDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !onChange) return;
    const r = e.currentTarget.getBoundingClientRect();
    captureDrag(e);
    const d: Extract<Drag, { kind: 'vel' }> = { kind: 'vel', top: r.top, height: r.height, work: [...notes] };
    drag.current = d;
    velAt(d, e, e.currentTarget);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'vel') { velAt(d, e, e.currentTarget); return; }
    if (d.kind === 'box') {
      if (!d.moved && Math.abs(e.clientX - d.x0) + Math.abs(e.clientY - d.y0) < 4) return;
      d.moved = true;
      const { u, p } = at(e);
      const g = grid.current!.getBoundingClientRect();
      const x = Math.min(Math.max(e.clientX, g.left), g.right), y = Math.min(Math.max(e.clientY, g.top), g.bottom);
      const x0 = Math.min(Math.max(d.x0, g.left), g.right), y0 = Math.min(Math.max(d.y0, g.top), g.bottom);
      setBox({ left: Math.min(x, x0) - g.left, top: Math.min(y, y0) - g.top, width: Math.abs(x - x0), height: Math.abs(y - y0) });
      setSel(new Set([...d.add, ...notesInBox(notes, { t0: d.u0, t1: u, p0: d.p0, p1: p })]));
      return;
    }
    const n0 = d.base[d.i]!;
    const du = (e.clientX - d.x0) / unitWidth, dp = -Math.round((e.clientY - d.y0) / rowHeight);
    if (d.kind === 'move') {
      const next = moveNotes(d.base, d.sel, snapTo(n0.t + du, snap) - n0.t, dp, length);
      onChange?.(next);
      const pitch = next[d.i]!.pitch;
      if (pitch !== d.pitch) { d.pitch = pitch; preview(pitch); }
    } else onChange?.(resizeNotes(d.base, d.sel, snapTo(n0.len + du, snap) - n0.len, { snap, length }));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    preview(null);
    if (d?.kind === 'box') { setBox(null); if (!d.moved) setSel(d.add); }
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key;
    const done = () => { e.preventDefault(); e.stopPropagation(); };
    if (!mod && !e.altKey) {
      if ((k === 'b' || k === 'B') && onDrawChange) { done(); onDrawChange(!draw); return; }
      if (onZoom && (k === '+' || k === '=')) { done(); onZoom({ x: 1.25, y: 1 }); return; }
      if (onZoom && (k === '-' || k === '_')) { done(); onZoom({ x: 0.8, y: 1 }); return; }
    }
    if (mod && (k === 'a' || k === 'A')) { done(); setSel(new Set(notes.map((_, i) => i))); return; }
    if (k === 'Escape' && sel.size) { done(); setSel(NONE); return; }
    if (!onChange || sel.size === 0) return;
    if (mod && (k === 'd' || k === 'D')) {
      done();
      const r = duplicateNotes(notes, sel, { snap: s, length });
      if (r) { onChange(r.notes); setSel(new Set(r.sel)); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') {
      done();
      onChange(notes.filter((_, i) => !sel.has(i)));
      setSel(NONE);
      grid.current?.focus({ preventScroll: true });
      return;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      done();
      const d = k === 'ArrowUp' ? 1 : -1;
      if (e.altKey || mod) onChange(notes.map((n, i) => (sel.has(i) ? { ...n, vel: Math.min(1, Math.max(0.01, Math.round((n.vel + d * 0.1) * 100) / 100)) } : n)));
      else onChange(moveNotes(notes, sel, 0, d * (e.shiftKey ? 12 : 1), length));
      return;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      done();
      const d = k === 'ArrowRight' ? s : -s;
      onChange(e.shiftKey ? resizeNotes(notes, sel, d, { snap: s, length }) : moveNotes(notes, sel, d, 0, length));
    }
  };

  // Zoom under the pointer: remember what the pointer is over, ask the app, and once the new size is drawn scroll so
  // the same beat and row sit under it again.
  const anchor = useRef<{ u: number; row: number; px: number; py: number } | null>(null);
  const live = useRef({ onZoom, unitWidth, rowHeight });
  live.current = { onZoom, unitWidth, rowHeight };
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mark = (cx: number, cy: number) => {
      const g = grid.current!.getBoundingClientRect(), r = el.getBoundingClientRect();
      anchor.current = { u: (cx - g.left) / live.current.unitWidth, row: (cy - g.top) / live.current.rowHeight, px: cx - r.left, py: cy - r.top };
    };
    const wheel = (e: WheelEvent) => {
      const zoom = live.current.onZoom;
      if (!zoom || !(e.ctrlKey || e.metaKey || e.altKey)) return;
      e.preventDefault();
      mark(e.clientX, e.clientY);
      const f = clampZoom(Math.exp(-e.deltaY * 0.01));
      zoom(e.altKey ? { x: 1, y: f } : { x: f, y: 1 });
    };
    // Safari reports a trackpad pinch as gesture events, not as a wheel.
    let last = 1;
    const gestureStart = (e: Event) => { if (live.current.onZoom) { e.preventDefault(); last = 1; } };
    const gestureChange = (e: Event) => {
      const zoom = live.current.onZoom;
      if (!zoom) return;
      e.preventDefault();
      const g = e as Event & { scale: number; clientX: number; clientY: number };
      mark(g.clientX, g.clientY);
      zoom({ x: clampZoom(g.scale / last), y: 1 });
      last = g.scale;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('gesturestart', gestureStart);
    el.addEventListener('gesturechange', gestureChange);
    return () => {
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('gesturestart', gestureStart);
      el.removeEventListener('gesturechange', gestureChange);
    };
  }, []);
  useLayoutEffect(() => {
    const a = anchor.current, el = root.current, g = grid.current;
    anchor.current = null;
    if (!a || !el || !g) return;
    const gr = g.getBoundingClientRect(), r = el.getBoundingClientRect();
    el.scrollLeft += gr.left + a.u * unitWidth - r.left - a.px;
    el.scrollTop += gr.top + a.row * rowHeight - r.top - a.py;
  }, [unitWidth, rowHeight]);

  const rowsBg = Array.from({ length: rows }, (_, k) => hi - k);
  // Lines at the snap, when they sit between the beat lines and are wide enough apart to read.
  const snapPx = snap > 0 && snap < beat && snap * unitWidth >= 5 ? snap * unitWidth : 0;
  const marks = ruler ? rollRulerMarks(length, beat, bar, beat * unitWidth >= 34) : [];
  const style = { '--pr-snap': snapPx ? `${snapPx}px` : '100000px', '--pr-w': `${W}px`, '--pr-h': `${H}px`, '--pr-row': `${rowHeight}px`, '--pr-beat': `${beat * unitWidth}px`, '--pr-bar': `${bar * unitWidth}px`, ...(color ? { '--pr-note': color } : {}) } as CSSProperties;
  const onHover = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const { p, x, y } = at(e);
    if (p < lo || p > hi) { if (hover) setHover(null); return; }
    setHover({ pitch: p, x, y });
  };
  return (
    <div ref={root} className="piano-roll" style={style} data-draw={draw || undefined} data-ruler={ruler || undefined} role="group" aria-label={label} onKeyDown={onKey}>
      <div className="pr-keys" aria-hidden={onPreview ? undefined : true}>
        {ruler ? <div className="pr-ruler-corner" /> : null}
        {rowsBg.map((p) => {
          const text = p % 12 === 0 || hover?.pitch === p ? noteName(p) : '';
          const black = BLACK.has(p % 12) || undefined;
          return onPreview ? (
            <button key={p} type="button" tabIndex={-1} className="pr-key" data-black={black} data-hover={hover?.pitch === p || undefined} aria-label={`Play ${noteName(p)}`}
              onPointerDown={(e) => { if (e.button !== 0) return; captureDrag(e); preview(p); }}
              onPointerUp={() => preview(null)} onPointerCancel={() => preview(null)} onLostPointerCapture={() => preview(null)}>{text}</button>
          ) : <div key={p} className="pr-key" data-black={black} data-hover={hover?.pitch === p || undefined}>{text}</div>;
        })}
      </div>
      <div className="pr-scroll">
        {ruler ? (
          <div className="pr-ruler" aria-hidden="true">
            {marks.map((m) => <span key={m.at} className="pr-mark" data-bar={m.bar || undefined} style={{ left: m.at * unitWidth }}>{m.label}</span>)}
          </div>
        ) : null}
        <div ref={grid} className="pr-grid" tabIndex={-1} onPointerDown={onGridDown} onDoubleClick={onGridDouble}
          onPointerMove={(e) => { onHover(e); move(e); }} onPointerLeave={() => setHover(null)} onPointerUp={up} onPointerCancel={up}
          aria-label={`${label}: ${draw ? 'draw mode, click to add a note' : 'double-click to add a note'}`}>
          {rowsBg.map((p, k) => (
            <div key={p} className="pr-row" aria-hidden="true" data-black={BLACK.has(p % 12) || undefined} data-key={scale?.includes(((p % 12) + 12) % 12) || undefined} data-hover={hover?.pitch === p || undefined} style={{ top: k * rowHeight }} />
          ))}
          <div className="pr-lines" aria-hidden="true" />
          {notes.map((n, i) => (n.pitch < lo || n.pitch > hi ? null : (
            <button key={i} type="button" className="pr-note" data-selected={sel.has(i) || undefined}
              style={{ left: n.t * unitWidth, top: (hi - n.pitch) * rowHeight, width: Math.max(4, n.len * unitWidth - 1), opacity: 0.45 + n.vel * 0.55 }}
              aria-label={`${noteName(n.pitch)}, beat ${+(n.t + 1).toFixed(3)}, ${+n.len.toFixed(3)} long, velocity ${Math.round(n.vel * 100)}%`}
              aria-pressed={onChange ? sel.has(i) : undefined}
              onPointerDown={(e) => onNoteDown(e, i)} onDoubleClick={(e) => { e.stopPropagation(); onNoteDouble(i); }}
              onFocus={() => { if (sel.size <= 1 && !sel.has(i)) setSel(new Set([i])); }} />
          )))}
          {box ? <div className="pr-box" aria-hidden="true" style={box} /> : null}
          {playhead !== null ? <div className="pr-playhead" aria-hidden="true" style={{ left: playhead * unitWidth }} /> : null}
          {hover && !drag.current ? <div className="pr-tip" aria-hidden="true" style={{ left: hover.x + 12, top: hover.y + 14 }}>{noteName(hover.pitch)}</div> : null}
        </div>
        {velocity ? (
          <div className="pr-vel" onPointerDown={onVelDown} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden="true">
            {notes.map((n, i) => <div key={i} className="pr-velbar" data-selected={sel.has(i) || undefined} style={{ left: n.t * unitWidth, height: `${Math.round(n.vel * 100)}%` }} />)}
          </div>
        ) : null}
      </div>
    </div>
  );
}
