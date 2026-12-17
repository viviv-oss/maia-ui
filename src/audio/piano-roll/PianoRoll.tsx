// PianoRoll (new in maia-ui, drawn in the hairline style of merope's prefs panes @ snapshot/flow-engine): a clip's
// notes on a pitch-by-time grid with a velocity lane under it. Select mode: click a note to select it, drag it to move
// (the right edge to resize), double-click empty space to add one. Draw mode: click or drag on empty space to draw a
// note, click a note to remove it. Every note is a focusable button: arrows move it (Shift+Up/Down an octave),
// Shift+Left/Right resize it, Alt+Up/Down change its velocity, Delete removes it. The app owns the notes. Brand-neutral.
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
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

type Drag = { kind: 'move' | 'resize' | 'draw' | 'vel'; i: number; x0: number; y0: number; n0: RollNote; base: readonly RollNote[] };

export function PianoRoll({
  label, notes, length, unitWidth = 48, rowHeight = 12, range, snap = 0.25, draw = false, color, playhead = null, scale,
  beat = 1, bar = 4, velocity = true, ruler = false, onChange,
}: PianoRollProps) {
  const [lo, hi] = useMemo(() => range ?? rollRange(notes), [range, notes]);
  const rows = hi - lo + 1;
  const W = length * unitWidth, H = rows * rowHeight;
  const [sel, setSel] = useState<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const edit = (next: RollNote[], focus?: number) => {
    onChange?.(next);
    if (focus !== undefined) { setSel(focus); requestAnimationFrame(() => btns.current[focus]?.focus()); }
  };
  const at = (e: { clientX: number; clientY: number }) => {
    const r = grid.current!.getBoundingClientRect();
    return { u: (e.clientX - r.left) / unitWidth, p: hi - Math.floor((e.clientY - r.top) / rowHeight) };
  };

  const onGridDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.target !== grid.current || !onChange) return;
    const { u, p } = at(e);
    if (!draw) { setSel(null); return; }
    const next = addNoteAt(notes, u, p, { snap, length });
    if (!next) return;
    captureDrag(e, { target: grid.current });
    drag.current = { kind: 'draw', i: next.length - 1, x0: e.clientX, y0: e.clientY, n0: next[next.length - 1]!, base: next };
    edit(next, next.length - 1);
  };
  const onGridDouble = (e: { clientX: number; clientY: number; target: unknown }) => {
    if (draw || e.target !== grid.current || !onChange) return;
    const { u, p } = at(e);
    const next = addNoteAt(notes, u, p, { snap, length });
    if (next) edit(next, next.length - 1);
  };
  const onNoteDown = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (e.button !== 0 || !onChange) return;
    e.stopPropagation();
    if (draw) { edit(notes.filter((_, j) => j !== i)); setSel(null); return; }
    setSel(i);
    const r = e.currentTarget.getBoundingClientRect();
    captureDrag(e, { target: grid.current });
    drag.current = { kind: e.clientX > r.right - 6 ? 'resize' : 'move', i, x0: e.clientX, y0: e.clientY, n0: notes[i]!, base: notes };
  };
  const onVelDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !onChange) return;
    const r = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - r.left) / unitWidth;
    // the note whose bar is nearest the pointer
    let i = -1, best = Infinity;
    notes.forEach((n, j) => { const d = Math.abs(n.t - u); if (d < best && d < Math.max(0.5, snap)) { best = d; i = j; } });
    if (i < 0) return;
    captureDrag(e);
    drag.current = { kind: 'vel', i, x0: r.top, y0: r.height, n0: notes[i]!, base: notes };
    setSel(i);
    move(e);
  };
  const move = (e: { clientX: number; clientY: number }) => {
    const d = drag.current;
    if (!d) return;
    const put = (n: RollNote) => onChange?.(d.base.map((x, j) => (j === d.i ? clampN(n, length) : x)));
    if (d.kind === 'vel') { put({ ...d.n0, vel: 1 - (e.clientY - d.x0) / d.y0 }); return; }
    const du = (e.clientX - d.x0) / unitWidth, dp = -Math.round((e.clientY - d.y0) / rowHeight);
    if (d.kind === 'move') put({ ...d.n0, t: snapTo(d.n0.t + du, snap), pitch: d.n0.pitch + dp });
    else put({ ...d.n0, len: Math.max(snap || 0.05, snapTo(d.n0.len + du, snap)) });
  };
  const up = () => { drag.current = null; };
  const onNoteKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (!onChange) return;
    const r = rollKey(e, notes[i]!, { snap, length });
    if (!r) return;
    e.preventDefault();
    e.stopPropagation();
    if (r === 'delete') { edit(notes.filter((_, j) => j !== i)); setSel(null); requestAnimationFrame(() => grid.current?.focus()); return; }
    edit(notes.map((x, j) => (j === i ? r : x)), i);
  };

  const rowsBg = Array.from({ length: rows }, (_, k) => hi - k);
  // Lines at the snap, when they sit between the beat lines and are wide enough apart to read.
  const snapPx = snap > 0 && snap < beat && snap * unitWidth >= 6 ? snap * unitWidth : 0;
  const marks = ruler ? rollRulerMarks(length, beat, bar, beat * unitWidth >= 34) : [];
  const style = { '--pr-snap': snapPx ? `${snapPx}px` : '100000px', '--pr-w': `${W}px`, '--pr-h': `${H}px`, '--pr-row': `${rowHeight}px`, '--pr-beat': `${beat * unitWidth}px`, '--pr-bar': `${bar * unitWidth}px`, ...(color ? { '--pr-note': color } : {}) } as CSSProperties;
  return (
    <div className="piano-roll" style={style} data-draw={draw || undefined} data-ruler={ruler || undefined} role="group" aria-label={label}>
      <div className="pr-keys" aria-hidden="true">
        {ruler ? <div className="pr-ruler-corner" /> : null}
        {rowsBg.map((p) => <div key={p} className="pr-key" data-black={BLACK.has(p % 12) || undefined}>{p % 12 === 0 ? noteName(p) : ''}</div>)}
      </div>
      <div className="pr-scroll">
        {ruler ? (
          <div className="pr-ruler" aria-hidden="true">
            {marks.map((m) => <span key={m.at} className="pr-mark" data-bar={m.bar || undefined} style={{ left: m.at * unitWidth }}>{m.label}</span>)}
          </div>
        ) : null}
        <div ref={grid} className="pr-grid" tabIndex={-1} onPointerDown={onGridDown} onDoubleClick={onGridDouble} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          aria-label={`${label}: ${draw ? 'draw mode, click to add a note' : 'double-click to add a note'}`}>
          {rowsBg.map((p, k) => (
            <div key={p} className="pr-row" aria-hidden="true" data-black={BLACK.has(p % 12) || undefined} data-key={scale?.includes(((p % 12) + 12) % 12) || undefined} style={{ top: k * rowHeight }} />
          ))}
          {notes.map((n, i) => (n.pitch < lo || n.pitch > hi ? null : (
            <button key={i} ref={(el) => { btns.current[i] = el; }} type="button" className="pr-note" data-selected={sel === i || undefined}
              style={{ left: n.t * unitWidth, top: (hi - n.pitch) * rowHeight, width: Math.max(4, n.len * unitWidth - 1), opacity: 0.45 + n.vel * 0.55 }}
              aria-label={`${noteName(n.pitch)}, beat ${+(n.t + 1).toFixed(3)}, ${+n.len.toFixed(3)} long, velocity ${Math.round(n.vel * 100)}%`}
              onPointerDown={(e) => onNoteDown(e, i)} onFocus={() => setSel(i)} onKeyDown={(e) => onNoteKey(e, i)} />
          )))}
          {playhead !== null ? <div className="pr-playhead" aria-hidden="true" style={{ left: playhead * unitWidth }} /> : null}
        </div>
        {velocity ? (
          <div className="pr-vel" onPointerDown={onVelDown} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden="true">
            {notes.map((n, i) => <div key={i} className="pr-velbar" data-selected={sel === i || undefined} style={{ left: n.t * unitWidth, height: `${Math.round(n.vel * 100)}%` }} />)}
          </div>
        ) : null}
      </div>
    </div>
  );
}
