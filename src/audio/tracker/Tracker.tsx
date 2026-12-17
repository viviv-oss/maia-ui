// maia-ui components built here (not in Merope) for a music tracker, in Merope's style.
// Style source: the hairlines, fills and mono type of merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).
// TrackerGrid (the pattern grid), MacroGraph (a per-tick sequence with loop and release markers), ClipLanes (an
// arrangement of clips on lanes) and SongMap (a whole song as a heat map with a lens). Brand-neutral: colours come in as props or CSS vars.

import {
  memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react';
import { captureDrag } from '../../lib/dragLock';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');
/** A field reads as empty when it holds only dots, dashes and spaces ("---", "..", "..."). */
export const isEmptyField = (s: string): boolean => /^[.\-\s]*$/.test(s);
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// ---------------------------------------------------------------------------------------------------------------------
// TrackerGrid

export interface TrackerField { id: string; label: string; width: number /* characters */ }
export interface TrackerColumn { id: string; label: string; sub?: string; muted?: boolean; color?: string }
export interface GridPos { row: number; col: number; field: number }
export interface GridSel { row0: number; row1: number; col0: number; col1: number }
export interface TrackerGridProps {
  label: string;
  columns: readonly TrackerColumn[];
  /** Sub-columns in every column, e.g. note(3) inst(2) vol(2) fx(3) fx(3). */
  fields: readonly TrackerField[];
  rows: number;
  /** One string per field. */
  cell: (row: number, col: number) => readonly string[];
  cursor: GridPos;
  selection?: GridSel | null;
  /** The lit row (the playhead). */
  playRow?: number | null;
  /** The row kept centred (FT2 style). Default cursor.row. */
  focusRow?: number;
  /** Default true: focusRow stays in the middle; false: it is only scrolled into view. */
  centred?: boolean;
  /** Accent every `beat` rows, stronger every `bar`. Defaults 4 and 16. */
  beat?: number;
  bar?: number;
  /** Edit mode: the cursor shows the edit colour. */
  editing?: boolean;
  /** Default: the row number as two hex digits. */
  rowLabel?: (row: number) => string;
  height?: number | string;
  /** Extra header content per column (mute and solo, a scope, a meter). */
  header?: (col: number) => ReactNode;
  /** A field was clicked. */
  onCursor?: (pos: GridPos) => void;
  /** Drag, or Shift-click from the cursor, to select; null clears. */
  onSelect?: (sel: GridSel | null) => void;
  /** The app wires the keyboard. */
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
}

const normSel = (s: GridSel): GridSel => ({
  row0: Math.min(s.row0, s.row1), row1: Math.max(s.row0, s.row1), col0: Math.min(s.col0, s.col1), col1: Math.max(s.col0, s.col1),
});

interface RowProps {
  base: string;
  row: number;
  label: string;
  values: readonly (readonly string[])[];
  sig: string;
  columns: readonly TrackerColumn[];
  fields: readonly TrackerField[];
  /** col * fields + field of the cursor when it is on this row, else -1. */
  cur: number;
  /** Selected columns on this row, or null. */
  sel0: number;
  sel1: number;
  play: boolean;
  accent: 0 | 1 | 2;
}

const GridRow = memo(function GridRow({ base, row, label, values, columns, fields, cur, sel0, sel1, play, accent }: RowProps) {
  const nf = fields.length;
  return (
    <div className="tg-row" role="row" aria-rowindex={row + 2} data-row={row} data-play={play || undefined}
      data-accent={accent || undefined} aria-current={play ? 'true' : undefined}>
      <span className="tg-num" role="rowheader">{label}</span>
      {columns.map((c, ci) => (
        <span key={c.id} className="tg-col" data-muted={c.muted || undefined} data-sel={ci >= sel0 && ci <= sel1 ? true : undefined}
          style={c.color ? ({ '--tg-col': c.color } as CSSProperties) : undefined}>
          {fields.map((f, fi) => {
            const text = values[ci]?.[fi] ?? '';
            const empty = isEmptyField(text);
            return (
              <span key={f.id} id={`${base}-r${row}-c${ci}-f${fi}`} role="gridcell" className="tg-field"
                data-field={f.id} data-col={ci} data-fi={fi} data-row={row} data-empty={empty || undefined}
                data-cursor={cur === ci * nf + fi || undefined}
                aria-selected={ci >= sel0 && ci <= sel1 ? true : undefined}
                aria-label={`${c.label} ${f.label} ${empty ? 'empty' : text}`}
                style={{ '--tg-w': `${f.width}ch` } as CSSProperties}>
                {text}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}, (a, b) => a.sig === b.sig && a.cur === b.cur && a.sel0 === b.sel0 && a.sel1 === b.sel1 && a.play === b.play
  && a.accent === b.accent && a.label === b.label && a.columns === b.columns && a.fields === b.fields);

/** The pattern grid of a tracker: a row per line, a column per channel, each column split into fields (note,
 *  instrument, volume, effects). It takes focus as one element and names the cursor's field with
 *  aria-activedescendant; the app handles keys through onKeyDown. Rows are memoised, so moving the playhead only
 *  redraws the two rows it leaves and enters. */
export function TrackerGrid({
  label, columns, fields, rows, cell, cursor, selection = null, playRow = null, focusRow, centred = true, beat = 4, bar = 16,
  editing = false, rowLabel = hex2, height = 420, header, onCursor, onSelect, onKeyDown,
}: TrackerGridProps) {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ anchor: GridPos; moved: boolean } | null>(null);
  const sel = selection ? normSel(selection) : null;
  const fr = clamp(focusRow ?? cursor.row, 0, Math.max(0, rows - 1));

  const data = useMemo(() => Array.from({ length: rows }, (_, r) => columns.map((_, c) => cell(r, c))), [rows, columns, cell]);

  useIsoLayout(() => {
    const el = scroller.current;
    const rowEl = el?.querySelector<HTMLElement>(`.tg-row[data-row="${fr}"]`);
    if (!el || !rowEl) return;
    if (centred) {
      const top = rowEl.offsetTop - (el.clientHeight - rowEl.offsetHeight) / 2;
      el.scrollTo({ top, behavior: 'auto' });
    } else {
      const head = el.querySelector<HTMLElement>('.tg-head')?.offsetHeight ?? 0;
      if (rowEl.offsetTop - head < el.scrollTop) el.scrollTo({ top: rowEl.offsetTop - head });
      else if (rowEl.offsetTop + rowEl.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTo({ top: rowEl.offsetTop + rowEl.offsetHeight - el.clientHeight });
    }
  }, [fr, centred, rows]);

  const posOf = (t: EventTarget | null): GridPos | null => {
    const el = (t as HTMLElement | null)?.closest?.('[data-fi]') as HTMLElement | null;
    if (!el) return null;
    return { row: Number(el.dataset.row), col: Number(el.dataset.col), field: Number(el.dataset.fi) };
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const p = posOf(e.target);
    if (!p || e.button !== 0) return;
    if (e.shiftKey && onSelect) {
      onSelect({ row0: cursor.row, row1: p.row, col0: cursor.col, col1: p.col });
      return;
    }
    drag.current = { anchor: p, moved: false };
    onCursor?.(p);
    onSelect?.(null);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !onSelect || !(e.buttons & 1)) return;
    const hit = posOf(document.elementFromPoint?.(e.clientX, e.clientY) ?? e.target);
    if (!hit) return;
    if (!d.moved && hit.row === d.anchor.row && hit.col === d.anchor.col) return;
    d.moved = true;
    onSelect({ row0: d.anchor.row, row1: hit.row, col0: d.anchor.col, col1: hit.col });
  };
  const up = () => { drag.current = null; };

  const nf = fields.length;
  const colW = `calc(${fields.reduce((n, f) => n + f.width, 0)}ch + ${Math.max(0, nf - 1)} * var(--tg-gap))`;
  const active = `${base}-r${clamp(cursor.row, 0, Math.max(0, rows - 1))}-c${cursor.col}-f${cursor.field}`;
  return (
    <div className="focus-ring-box tracker-grid-box">
    <div ref={scroller} className="tracker-grid" role="grid" aria-label={label} aria-rowcount={rows + 1}
      aria-colcount={columns.length * nf + 1} aria-activedescendant={rows ? active : undefined} tabIndex={0}
      data-editing={editing || undefined} data-centred={centred || undefined}
      style={{ height, '--tg-fields': nf, '--tg-colw': colW } as CSSProperties}
      onKeyDown={onKeyDown} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="tg-head" role="row" aria-rowindex={1}>
        <span className="tg-num" role="columnheader" aria-label="Row" />
        {columns.map((c, ci) => (
          <span key={c.id} className="tg-col tg-colhead" role="columnheader" data-muted={c.muted || undefined}
            style={c.color ? ({ '--tg-col': c.color } as CSSProperties) : undefined}>
            <span className="tg-collabel">{c.label}{c.sub ? <span className="tg-colsub"> {c.sub}</span> : null}</span>
            {header ? <span className="tg-colextra">{header(ci)}</span> : null}
          </span>
        ))}
      </div>
      {centred ? <div className="tg-pad" aria-hidden="true" /> : null}
      {data.map((values, r) => (
        <GridRow key={r} base={base} row={r} label={rowLabel(r)} values={values} sig={values.map((v) => v.join('\u0001')).join('\u0002')}
          columns={columns} fields={fields} cur={cursor.row === r ? cursor.col * nf + cursor.field : -1}
          sel0={sel && r >= sel.row0 && r <= sel.row1 ? sel.col0 : -1} sel1={sel && r >= sel.row0 && r <= sel.row1 ? sel.col1 : -2}
          play={playRow === r} accent={r % bar === 0 ? 2 : r % beat === 0 ? 1 : 0} />
      ))}
      {centred ? <div className="tg-pad" aria-hidden="true" /> : null}
    </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// MacroGraph

export interface MacroGraphProps {
  label: string;
  /** Integers. */
  values: readonly number[];
  /** e.g. volume 0..15, arp -12..12, pitch -16..16, duty 0..255. */
  min: number;
  max: number;
  /** While drawing. Without it the graph is read-only. */
  onChange?: (values: number[]) => void;
  /** Stroke end (an undo point). */
  onCommit?: (values: number[]) => void;
  loop?: number | null;
  release?: number | null;
  onLoop?: (step: number | null) => void;
  onRelease?: (step: number | null) => void;
  /** Lit step while a note plays. */
  playStep?: number | null;
  /** Draw from a zero line (arp, pitch). */
  bipolar?: boolean;
  format?: (v: number) => string;
  height?: number;
  color?: string;
  /** Show the label above the bars. Default true. */
  showLabel?: boolean;
}

/** Values after a stroke from (i0, v0) to (i1, v1), every step between set along the line and rounded to integers in
 *  min..max. Exported for tests. */
export function strokeSteps(values: readonly number[], i0: number, v0: number, i1: number, v1: number, min: number, max: number): number[] {
  const out = values.slice();
  const n = out.length;
  if (!n) return out;
  const a = clamp(i0, 0, n - 1), b = clamp(i1, 0, n - 1);
  const put = (i: number, v: number) => { out[i] = clamp(Math.round(v), min, max); };
  if (a === b) { put(b, v1); return out; }
  const dir = b > a ? 1 : -1;
  for (let i = a; i !== b + dir; i += dir) put(i, v0 + ((v1 - v0) * (i - a)) / (b - a));
  return out;
}

/** A Famitracker-style macro: one bar per tick, drawn with the pointer, with loop and release markers on a strip
 *  under the bars. One tab stop: Left and Right move between steps, Up and Down change the value (Shift: a quarter of
 *  the range), L puts the loop at the focused step (again clears it), R the release. Click the strip to place the
 *  loop marker, Shift-click (or Alt-click) the release; click a marker to clear it. */
export function MacroGraph({
  label, values, min, max, onChange, onCommit, loop = null, release = null, onLoop, onRelease, playStep = null,
  bipolar = false, format = String, height = 120, color, showLabel = true,
}: MacroGraphProps) {
  const field = useRef<HTMLDivElement>(null);
  const last = useRef<[number, number] | null>(null);
  const live = useRef<number[]>([]);
  const [focusState, setFocus] = useState(0);
  const focus = focusState;
  const readOnly = !onChange;
  const n = values.length;
  const span = Math.max(1, max - min);
  const zero = bipolar ? clamp(-min / span, 0, 1) : 0;
  const level = (v: number) => (clamp(v, min, max) - min) / span;

  const at = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const r = field.current!.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * n);
    const f = clamp(1 - (e.clientY - r.top) / Math.max(1, r.height), 0, 1);
    return [clamp(i, 0, n - 1), min + f * span];
  };
  const draw = (e: PointerEvent<HTMLDivElement>) => {
    if (!onChange || !last.current) return;
    const [i, v] = at(e);
    const [i0, v0] = last.current;
    live.current = strokeSteps(live.current, i0, v0, i, v, min, max);
    last.current = [i, v];
    onChange(live.current);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!onChange || e.button !== 0 || !n) return;
    e.preventDefault();
    captureDrag(e, { target: field.current });
    live.current = values.slice();
    last.current = at(e);
    setFocus(last.current[0]);
    draw(e);
  };
  const up = () => {
    if (!last.current) return;
    last.current = null;
    onCommit?.(live.current);
  };
  const moveTo = (i: number) => {
    const to = clamp(i, 0, Math.max(0, n - 1));
    setFocus(to);
    field.current?.querySelector<HTMLElement>(`[data-step="${to}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const ds = (e.target as HTMLElement).dataset?.step;
    const focus = ds !== undefined ? Number(ds) : focusState;
    const v = values[focus] ?? 0;
    const big = Math.max(1, Math.round(span / 4));
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft': e.preventDefault(); moveTo(focus - 1); return;
      case 'ArrowRight': e.preventDefault(); moveTo(focus + 1); return;
      case 'Home': e.preventDefault(); moveTo(0); return;
      case 'End': e.preventDefault(); moveTo(n - 1); return;
      case 'ArrowUp': next = v + (e.shiftKey ? big : 1); break;
      case 'ArrowDown': next = v - (e.shiftKey ? big : 1); break;
      case 'PageUp': next = v + big; break;
      case 'PageDown': next = v - big; break;
      case 'l': case 'L': e.preventDefault(); onLoop?.(loop === focus ? null : focus); return;
      case 'r': case 'R': e.preventDefault(); onRelease?.(release === focus ? null : focus); return;
      default: return;
    }
    e.preventDefault();
    if (!onChange) return;
    const out = values.slice();
    out[focus] = clamp(next, min, max);
    onChange(out);
    onCommit?.(out);
  };
  const strip = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !n) return;
    const r = e.currentTarget.getBoundingClientRect();
    const i = clamp(Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * n), 0, n - 1);
    if (e.shiftKey || e.altKey) onRelease?.(release === i ? null : i);
    else onLoop?.(loop === i ? null : i);
  };

  return (
    <div className="macro-graph" data-readonly={readOnly || undefined}
      style={{ '--steps': Math.max(1, n), '--macro-height': `${height}px`, '--macro-zero': zero, ...(color ? { '--macro-on': color } : {}) } as CSSProperties}>
      {showLabel ? <span className="macro-title" aria-hidden="true">{label}</span> : null}
      <div ref={field} className="macro-bars" role="group" aria-label={label} aria-readonly={readOnly || undefined}
        aria-description="Left and Right move, Up and Down change, L sets the loop, R the release"
        onPointerDown={down} onPointerMove={draw} onPointerUp={up} onPointerCancel={up} onKeyDown={onKey}>
        {bipolar ? <span className="macro-zero" aria-hidden="true" /> : null}
        {values.map((v, i) => {
          const lv = level(v);
          const lo = Math.min(lv, zero), hi = Math.max(lv, zero);
          const inLoop = loop !== null && i >= loop && (release === null || i < release);
          return (
            <span key={i} className="macro-cell" data-loop={inLoop || undefined} data-release={release !== null && i >= release ? true : undefined}
              data-now={playStep === i || undefined}>
              <span className="macro-bar" role="slider" data-step={i} tabIndex={i === focus ? 0 : -1}
                aria-label={`Step ${i + 1}${loop === i ? ', loop' : ''}${release === i ? ', release' : ''}`}
                aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={format(v)} aria-orientation="vertical"
                aria-disabled={readOnly || undefined} onFocus={() => setFocus(i)}
                style={{ '--lo': bipolar ? lo : 0, '--hi': bipolar ? hi : lv } as CSSProperties} />
            </span>
          );
        })}
      </div>
      <div className="macro-strip" aria-hidden="true" onPointerDown={strip} data-readonly={!onLoop && !onRelease ? true : undefined}>
        {values.map((_, i) => (
          <span key={i} className="macro-mark" data-loop={loop === i || undefined} data-release={release === i || undefined}>
            {loop === i ? '↻' : release === i ? '⤓' : ''}
          </span>
        ))}
      </div>
      <div className="macro-legend">
        <span>{loop !== null ? `Loop from ${loop + 1}` : 'No loop'}</span>
        <span>{release !== null ? `Release at ${release + 1}` : 'No release'}</span>
        <span>{n} steps</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// ClipLanes

export interface ClipLane { id: string; label: string; muted?: boolean; color?: string }
export interface Clip {
  id: string;
  lane: number;
  start: number;
  length: number;
  label: string;
  /** Draw repeat seams every n units inside the clip. */
  repeatEvery?: number;
  /** t and len in units from the clip start; drawn as a mini piano roll. */
  notes?: readonly { t: number; len: number; pitch: number }[];
  /** An optional effect lane, 0..1. */
  fx?: readonly { t: number; v: number }[];
  selected?: boolean;
}
export interface ClipLanesProps {
  label: string;
  lanes: readonly ClipLane[];
  /** Total units shown. */
  length: number;
  /** Px per unit. */
  unitWidth: number;
  /** Bar marks. */
  ruler?: readonly { at: number; label: string }[];
  clips: readonly Clip[];
  /** In units. */
  playhead?: number | null;
  loop?: { start: number; end: number } | null;
  /** Units to snap moves and resizes to. Default 1. */
  snap?: number;
  /** Snaps a unit to the nearest boundary (frames); overrides snap. */
  snapTo?: (unit: number) => number;
  onSelect?: (id: string | null, additive: boolean) => void;
  /** Double-click or Enter. */
  onOpen?: (id: string) => void;
  /** On drop (pointer) or arrow keys. */
  onMove?: (id: string, lane: number, start: number) => void;
  /** Drag the right edge, or Shift+arrows. */
  onResize?: (id: string, length: number) => void;
  /** Cmd/Ctrl+D. */
  onDuplicate?: (id: string) => void;
  /** Delete or Backspace. */
  onDelete?: (id: string) => void;
  /** Click the ruler. */
  onSeek?: (unit: number) => void;
  /** Drag on the ruler; Alt-click clears. */
  onLoop?: (loop: { start: number; end: number } | null) => void;
  /** Lane height in px. Default 72. */
  height?: number;
  /** A header per lane (a TrackHeader with mute, solo, arm) in place of the plain label. Added 6 Dec 2026. */
  laneHead?: (lane: ClipLane, index: number) => ReactNode;
}

/** The snapped unit for a raw one: snapTo when given, else the nearest multiple of snap. Exported for tests. */
export function snapUnit(u: number, snap = 1, snapTo?: (unit: number) => number): number {
  return snapTo ? snapTo(u) : Math.round(u / Math.max(1e-9, snap)) * snap;
}

/** The next snapped position from `from` in direction `dir` (keyboard moves). */
function stepSnap(from: number, dir: 1 | -1, snap: number, snapTo?: (u: number) => number): number {
  if (!snapTo) return from + dir * snap;
  for (let u = from + dir, i = 0; i < 100000; u += dir, i++) {
    const s = snapTo(u);
    if (dir > 0 ? s > from : s < from) return s;
    if (u < 0) return from;
  }
  return from;
}

interface Ghost { id: string; mode: 'move' | 'resize'; lane: number; start: number; length: number; x0: number; y0: number; moved: boolean }

/** An arrangement: lanes left to right on a unit timeline (rows, beats), each clip a block you can move between
 *  lanes, resize (to repeat a pattern), duplicate, delete and open. Clips are buttons with one tab stop: arrows move
 *  the focused clip (Up and Down change lane), Shift+Left/Right resizes, Enter opens, Cmd/Ctrl+D duplicates, Delete
 *  removes. A drag shows a ghost and reports only on drop. The playhead and loop region run down every lane. */
export function ClipLanes({
  label, lanes, length, unitWidth, ruler = [], clips, playhead = null, loop = null, snap = 1, snapTo,
  onSelect, onOpen, onMove, onResize, onDuplicate, onDelete, onSeek, onLoop, height = 72, laneHead,
}: ClipLanesProps) {
  const body = useRef<HTMLDivElement>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [ghost, setGhostState] = useState<Ghost | null>(null);
  const ghostRef = useRef<Ghost | null>(null);
  const setGhost = (g: Ghost | null) => { ghostRef.current = g; setGhostState(g); };
  const [loopDrag, setLoopDragState] = useState<{ a: number; b: number } | null>(null);
  const loopRef = useRef<{ a: number; b: number } | null>(null);
  const setLoopDrag = (d: { a: number; b: number } | null) => { loopRef.current = d; setLoopDragState(d); };
  const width = Math.max(1, length) * unitWidth;
  const tabId = focusId && clips.some((c) => c.id === focusId) ? focusId : (clips.find((c) => c.selected) ?? clips[0])?.id ?? null;

  const unitAt = (clientX: number, el: HTMLElement) => (clientX - el.getBoundingClientRect().left) / unitWidth;

  const clipDown = (e: PointerEvent<HTMLButtonElement>, c: Clip) => {
    if (e.button !== 0) return;
    onSelect?.(c.id, e.shiftKey || e.metaKey || e.ctrlKey);
    setFocusId(c.id);
    const r = e.currentTarget.getBoundingClientRect();
    const resize = !!onResize && e.clientX > r.right - 8;
    if (!resize && !onMove) return;
    captureDrag(e);
    setGhost({ id: c.id, mode: resize ? 'resize' : 'move', lane: c.lane, start: c.start, length: c.length, x0: e.clientX, y0: e.clientY, moved: false });
  };
  const clipMove = (e: PointerEvent<HTMLButtonElement>, c: Clip) => {
    const ghost = ghostRef.current;
    if (!ghost || ghost.id !== c.id) return;
    const dx = (e.clientX - ghost.x0) / unitWidth, dy = e.clientY - ghost.y0;
    if (!ghost.moved && Math.abs(e.clientX - ghost.x0) < 3 && Math.abs(dy) < 3) return;
    if (ghost.mode === 'resize') {
      const end = Math.max(c.start + 1, snapUnit(c.start + c.length + dx, snap, snapTo));
      setGhost({ ...ghost, moved: true, length: Math.max(snapTo ? 1 : snap, end - c.start) });
    } else {
      const start = Math.max(0, snapUnit(c.start + dx, snap, snapTo));
      const lane = clamp(c.lane + Math.round(dy / height), 0, lanes.length - 1);
      setGhost({ ...ghost, moved: true, start, lane });
    }
  };
  const clipUp = (c: Clip) => {
    const g = ghostRef.current;
    setGhost(null);
    if (!g || g.id !== c.id || !g.moved) return;
    if (g.mode === 'resize') { if (g.length !== c.length) onResize?.(c.id, g.length); }
    else if (g.start !== c.start || g.lane !== c.lane) onMove?.(c.id, g.lane, g.start);
  };
  const clipKey = (e: KeyboardEvent<HTMLButtonElement>, c: Clip) => {
    const k = e.key;
    if (k === 'Enter') { e.preventDefault(); onOpen?.(c.id); return; }
    if ((k === 'd' || k === 'D') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onDuplicate?.(c.id); return; }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); onDelete?.(c.id); return; }
    if (k === 'Tab') return;
    const dir = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
    if (dir && e.shiftKey) {
      e.preventDefault();
      const end = stepSnap(c.start + c.length, dir, snap, snapTo);
      if (end > c.start) onResize?.(c.id, end - c.start);
      return;
    }
    if (dir && (e.altKey || !onMove)) {
      // Alt+arrows (or no moving): walk focus between clips in time order on this lane
      e.preventDefault();
      const same = clips.filter((x) => x.lane === c.lane).sort((a, b) => a.start - b.start);
      const to = same[same.indexOf(c) + dir];
      if (to) focusClip(to.id);
      return;
    }
    if (dir) { e.preventDefault(); onMove?.(c.id, c.lane, Math.max(0, stepSnap(c.start, dir as 1 | -1, snap, snapTo))); return; }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      const lane = clamp(c.lane + (k === 'ArrowDown' ? 1 : -1), 0, lanes.length - 1);
      if (lane !== c.lane) onMove?.(c.id, lane, c.start);
    }
  };
  const focusClip = (id: string) => {
    setFocusId(id);
    body.current?.querySelector<HTMLElement>(`[data-clip="${CSS.escape(id)}"]`)?.focus();
  };

  const rulerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const u = Math.max(0, unitAt(e.clientX, e.currentTarget));
    if (e.altKey) { onLoop?.(null); return; }
    captureDrag(e);
    setLoopDrag({ a: u, b: u });
  };
  const rulerMove = (e: PointerEvent<HTMLDivElement>) => {
    const loopDrag = loopRef.current;
    if (!loopDrag) return;
    setLoopDrag({ ...loopDrag, b: Math.max(0, unitAt(e.clientX, e.currentTarget)) });
  };
  const rulerUp = () => {
    const d = loopRef.current;
    setLoopDrag(null);
    if (!d) return;
    const a = snapUnit(Math.min(d.a, d.b), snap, snapTo), b = snapUnit(Math.max(d.a, d.b), snap, snapTo);
    if (Math.abs(d.b - d.a) < 0.5 || a === b) onSeek?.(Math.floor(d.a));
    else onLoop?.({ start: a, end: b });
  };
  const shownLoop = loopDrag && Math.abs(loopDrag.b - loopDrag.a) >= 0.5 ? { start: Math.min(loopDrag.a, loopDrag.b), end: Math.max(loopDrag.a, loopDrag.b) } : loop;

  return (
    <div className="clip-lanes" role="group" aria-label={label} style={{ '--lane-h': `${height}px`, '--unit': `${unitWidth}px` } as CSSProperties}>
      {laneHead ? (
        <div className="cl-labels cl-heads">
          <span className="cl-label cl-rulerlabel" aria-hidden="true" />
          {lanes.map((l, i) => <div key={l.id} className="cl-label cl-head" data-muted={l.muted || undefined}>{laneHead(l, i)}</div>)}
        </div>
      ) : (
        <div className="cl-labels" aria-hidden="true">
          <span className="cl-label cl-rulerlabel" />
          {lanes.map((l) => <span key={l.id} className="cl-label" data-muted={l.muted || undefined}>{l.label}</span>)}
        </div>
      )}
      <div className="cl-scroll">
        <div ref={body} className="cl-body" style={{ width }}>
          <div className="cl-ruler" role="slider" aria-label="Timeline: click to seek, drag to loop" tabIndex={-1}
            aria-valuemin={0} aria-valuemax={length} aria-valuenow={playhead ?? 0}
            onPointerDown={rulerDown} onPointerMove={rulerMove} onPointerUp={rulerUp} onPointerCancel={() => setLoopDrag(null)}>
            {ruler.map((m) => <span key={m.at} className="cl-mark" style={{ left: m.at * unitWidth }}>{m.label}</span>)}
          </div>
          {lanes.map((l, li) => (
            <div key={l.id} className="cl-lane" role="list" aria-label={l.label} data-muted={l.muted || undefined}
              style={{ '--clip': l.color ?? `var(--track-${li % 12}, var(--info))` } as CSSProperties}
              onPointerDown={(e) => { if (e.target === e.currentTarget) onSelect?.(null, false); }}>
              {clips.filter((c) => c.lane === li).map((c) => (
                <span key={c.id} role="listitem" className="cl-item">
                  <ClipBlock clip={c} unitWidth={unitWidth} tab={c.id === tabId} dim={ghost?.id === c.id && ghost.moved}
                    onPointerDown={(e) => clipDown(e, c)} onPointerMove={(e) => clipMove(e, c)} onPointerUp={() => clipUp(c)}
                    onPointerCancel={() => setGhost(null)} onDoubleClick={() => onOpen?.(c.id)} onKeyDown={(e) => clipKey(e, c)}
                    onFocus={() => setFocusId(c.id)} />
                </span>
              ))}
            </div>
          ))}
          {ghost && ghost.moved ? (
            <span className="cl-ghost" aria-hidden="true"
              style={{ left: ghost.start * unitWidth, width: ghost.length * unitWidth, top: `calc(var(--cl-ruler) + ${ghost.lane} * var(--lane-h))` }} />
          ) : null}
          {shownLoop ? <span className="cl-loop" aria-hidden="true" style={{ left: shownLoop.start * unitWidth, width: (shownLoop.end - shownLoop.start) * unitWidth }} /> : null}
          {playhead !== null ? <span className="cl-playhead" aria-hidden="true" style={{ transform: `translateX(${playhead * unitWidth}px)` }} /> : null}
        </div>
      </div>
    </div>
  );
}

interface ClipBlockProps {
  clip: Clip;
  unitWidth: number;
  tab: boolean;
  dim: boolean;
  onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
  onDoubleClick: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onFocus: () => void;
}

function ClipBlock({ clip: c, unitWidth, tab, dim, ...on }: ClipBlockProps) {
  const notes = c.notes ?? [];
  const lo = notes.length ? Math.min(...notes.map((n) => n.pitch)) : 0;
  const hi = notes.length ? Math.max(...notes.map((n) => n.pitch)) : 0;
  const range = Math.max(1, hi - lo + 1);
  const seams = c.repeatEvery && c.repeatEvery > 0 ? Math.floor((c.length - 1e-9) / c.repeatEvery) : 0;
  return (
    <button type="button" className="cl-clip" data-clip={c.id} data-selected={c.selected || undefined} data-dim={dim || undefined}
      tabIndex={tab ? 0 : -1} aria-pressed={!!c.selected}
      aria-label={`${c.label}, from ${c.start} for ${c.length}${seams ? `, repeats ${seams + 1} times` : ''}`}
      style={{ left: c.start * unitWidth, width: Math.max(4, c.length * unitWidth) }} {...on}>
      <span className="cl-clip-name">{c.label}</span>
      <span className="cl-roll" aria-hidden="true">
        {notes.map((n, i) => (
          <span key={i} className="cl-note" style={{
            left: n.t * unitWidth, width: Math.max(2, n.len * unitWidth - 1),
            bottom: `${((n.pitch - lo) / range) * 100}%`, height: `${Math.max(8, 100 / range)}%`,
          }} />
        ))}
      </span>
      {c.fx?.length ? (
        <span className="cl-fx" aria-hidden="true">
          {c.fx.map((f, i) => <span key={i} className="cl-fxbar" style={{ left: f.t * unitWidth, height: `${clamp(f.v, 0, 1) * 100}%`, width: Math.max(1, unitWidth - 1) }} />)}
        </span>
      ) : null}
      {Array.from({ length: seams }, (_, i) => <span key={i} className="cl-seam" aria-hidden="true" style={{ left: (i + 1) * (c.repeatEvery ?? 0) * unitWidth }} />)}
      <span className="cl-handle" aria-hidden="true" />
    </button>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// SongMap

export interface SongMapProps {
  label: string;
  lanes: readonly { label: string; values: readonly number[] /* 0..1 per unit */; color?: string; muted?: boolean }[];
  /** Unit. */
  playhead?: number | null;
  /** Highlighted window. */
  lens?: { start: number; end: number } | null;
  /** Frame boundaries. */
  marks?: readonly number[];
  onSeek?: (unit: number) => void;
  height?: number;
}

/** A whole song at a glance: one band per lane, each unit (row) lit by how much is happening there, frame marks,
 *  a lens on the window being shown and the playhead. One focusable slider: arrows move a focus mark (Shift: 16),
 *  Home and End jump, Enter seeks there; a click seeks. Drawn on a canvas in the page's own colours. */
export function SongMap({ label, lanes, playhead = null, lens = null, marks = [], onSeek, height = 88 }: SongMapProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const units = Math.max(1, ...lanes.map((l) => l.values.length));
  const [pos, setPos] = useState<number | null>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    const w = (c.width = Math.max(1, Math.round(c.clientWidth * dpr))), h = (c.height = Math.max(1, Math.round(c.clientHeight * dpr)));
    const g = c.getContext('2d');
    if (!g) return;
    const css = getComputedStyle(c);
    const ink = css.getPropertyValue('--ink').trim() || '#f6f6f3';
    const accent = css.getPropertyValue('--map-on').trim() || ink;
    const live = css.getPropertyValue('--live').trim() || '#8affc1';
    g.clearRect(0, 0, w, h);
    const bandH = h / Math.max(1, lanes.length), uw = w / units;
    lanes.forEach((l, li) => {
      // no colour given: the theme's clip palette (--track-N), so song maps match the arrangement
      g.fillStyle = l.color || css.getPropertyValue(`--track-${li % 12}`).trim() || accent;
      for (let u = 0; u < l.values.length; u++) {
        const v = clamp(l.values[u] ?? 0, 0, 1);
        if (v <= 0) continue;
        g.globalAlpha = (l.muted ? 0.25 : 1) * (0.18 + 0.82 * v);
        g.fillRect(u * uw, li * bandH + 1 * dpr, Math.max(1, uw - (uw > 3 ? 1 : 0)), bandH - 2 * dpr);
      }
    });
    g.globalAlpha = 0.35;
    g.fillStyle = ink;
    for (const m of marks) g.fillRect(Math.round(m * uw), 0, Math.max(1, dpr), h);
    if (lens) {
      g.globalAlpha = 1;
      g.strokeStyle = ink;
      g.lineWidth = 1.5 * dpr;
      g.strokeRect(lens.start * uw + dpr, dpr, Math.max(2, (lens.end - lens.start) * uw) - 2 * dpr, h - 2 * dpr);
    }
    if (pos !== null) {
      g.globalAlpha = 0.9;
      g.fillStyle = ink;
      g.fillRect(pos * uw, 0, Math.max(2 * dpr, uw), 3 * dpr);
      g.fillRect(pos * uw, h - 3 * dpr, Math.max(2 * dpr, uw), 3 * dpr);
    }
    if (playhead !== null) {
      g.globalAlpha = 1;
      g.fillStyle = live;
      g.fillRect(playhead * uw, 0, Math.max(2 * dpr, uw), h);
    }
    g.globalAlpha = 1;
  }, [lanes, units, playhead, lens, marks, pos]);

  const seekAt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const u = clamp(Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * units), 0, units - 1);
    setPos(u);
    onSeek?.(u);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const p = pos ?? playhead ?? 0;
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1, PageUp: 16, PageDown: -16 };
    if (e.key in moves) { e.preventDefault(); setPos(clamp(p + moves[e.key]! * (e.shiftKey ? 16 : 1), 0, units - 1)); return; }
    if (e.key === 'Home') { e.preventDefault(); setPos(0); return; }
    if (e.key === 'End') { e.preventDefault(); setPos(units - 1); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSeek?.(p); }
  };
  const shown = pos ?? playhead ?? 0;
  return (
    <div className="song-map" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={units - 1}
      aria-valuenow={shown} aria-valuetext={`Row ${shown + 1} of ${units}${playhead !== null ? `, playing ${playhead + 1}` : ''}`}
      aria-description="Arrows move, Enter jumps there" style={{ height }} onPointerDown={seekAt} onKeyDown={onKey}
      onBlur={() => setPos(null)}>
      <div className="song-map-labels" aria-hidden="true">
        {lanes.map((l, i) => <span key={i} data-muted={l.muted || undefined}>{l.label}</span>)}
      </div>
      <canvas ref={canvas} className="song-map-canvas" aria-hidden="true" />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Layout

/** Stacks tracker pieces (song map, grid, editors, arrangement) with the library's section spacing; a Note or Help
 *  right after a piece sits close under it as its caption. */
export function TrackerStack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `tracker-stack ${className}` : 'tracker-stack'}>{children}</div>;
}

/** The transport row: a PlayButton (or Transport) with its controls and a note, centred on the button, aligned to
 *  the content's left edge. */
export function TrackerBar({ label, children }: { label?: string; children: ReactNode }) {
  return <div className="tracker-bar" role={label ? 'group' : undefined} aria-label={label}>{children}</div>;
}
