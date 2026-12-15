// Sandbox is new in maia-ui (not in merope), on the button and Segmented styles of merope src/styles @
// snapshot/flow-engine (df1621e). Made 14 Dec 2026 for playing with a look's settings like a sandbox (holo-arsenal's dock).
// - History: undo and redo, where changes close together are one step (a drag is one step).
// - flipSnapshot: A and B, two versions to flip between.
// - RemixBar: Remix, Undo, Redo, A/B, Copy link and Reset in one toolbar; LockToggle keeps a setting out of a remix.
// - DragOutGrip, FloatWidget and WidgetHome: drag one control out of its panel onto the screen as a small floating
//   widget; its home spot says it is out, with a way back. placeWidget keeps widgets on screen and off each other.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Captioned, IconButton, PillButton } from './Buttons';
import { Segmented } from './Controls';
import { CloseIcon, CopyIcon, LockIcon, RedoIcon, RestoreIcon, ShuffleIcon, UndoIcon, UnlockIcon } from './Icons';

// ---------- history ----------

/** Undo and redo over whole states. Call `record(current)` just before each change: changes closer together than
 *  `group` ms are one step, so a drag undoes in one go. `cut()` makes the next change a step of its own. */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  private last = -Infinity;
  constructor(readonly limit = 100, readonly group = 600) {}
  record(current: T, at = performance.now()) {
    if (at - this.last > this.group) {
      this.past.push(current);
      if (this.past.length > this.limit) this.past.shift();
      this.future = [];
    }
    this.last = at;
  }
  cut() { this.last = -Infinity; }
  /** The state to go back to (null when there is none); `current` becomes a redo. */
  undo(current: T): T | null { const v = this.past.pop(); if (v === undefined) return null; this.future.push(current); this.cut(); return v; }
  redo(current: T): T | null { const v = this.future.pop(); if (v === undefined) return null; this.past.push(current); this.cut(); return v; }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
}

// ---------- A/B snapshots ----------

export type Slot = 'A' | 'B';
export interface Snapshots<T> { A: T | null; B: T | null }
/** Flip from one snapshot to the other: what is showing now is kept in `from`, and `to` is shown (the first flip
 *  copies now into both, so A and B start the same and part from there). */
export function flipSnapshot<T>(slots: Snapshots<T>, current: T, from: Slot, to: Slot): { slots: Snapshots<T>; show: T } {
  if (from === to) return { slots, show: current };
  const next = { ...slots, [from]: current } as Snapshots<T>;
  const show = next[to] ?? current;
  next[to] = show;
  return { slots: next, show };
}

// ---------- placing a widget ----------

export interface WidgetRect { x: number; y: number; w: number; h: number }
const overlaps = (a: WidgetRect, b: WidgetRect, m: number) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;

/** Where a widget of `size` goes when dropped at `want`: inside `bounds` (with `margin`), and off every `avoid` rect
 *  (the panel, a player bar, other widgets). Tries the spot asked for, then the nearest free spot around it; if the
 *  screen is full, the nearest spot inside the bounds. */
export function placeWidget(want: { x: number; y: number }, size: { w: number; h: number }, bounds: { w: number; h: number }, avoid: readonly WidgetRect[] = [], margin = 8): { x: number; y: number } {
  const clampX = (x: number) => Math.max(margin, Math.min(x, bounds.w - size.w - margin));
  const clampY = (y: number) => Math.max(margin, Math.min(y, bounds.h - size.h - margin));
  const free = (x: number, y: number) => !avoid.some((r) => overlaps({ x, y, w: size.w, h: size.h }, r, margin / 2));
  const x0 = clampX(want.x), y0 = clampY(want.y);
  if (free(x0, y0)) return { x: x0, y: y0 };
  let best: { x: number; y: number; d: number } | null = null;
  const step = 12;
  for (let y = margin; y <= bounds.h - size.h - margin; y += step) {
    for (let x = margin; x <= bounds.w - size.w - margin; x += step) {
      if (!free(x, y)) continue;
      const d = (x - x0) ** 2 + (y - y0) ** 2;
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  return best ? { x: best.x, y: best.y } : { x: x0, y: y0 };
}

// ---------- the bar ----------

export interface RemixBarProps {
  onRemix: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  slot: Slot;
  onSlot: (s: Slot) => void;
  onCopyLink?: () => void;
  onReset: () => void;
  /** Words under the icons (a roomy toolbar); otherwise tooltips only. */
  captions?: boolean;
  vertical?: boolean;
}

/** Remix, Undo, Redo, A/B, Copy link and Reset: the things you do to a whole look while trying things. */
export function RemixBar({ onRemix, onUndo, onRedo, canUndo, canRedo, slot, onSlot, onCopyLink, onReset, captions = false, vertical = false }: RemixBarProps) {
  const b = (word: string, button: ReactNode) => (captions ? <Captioned word={word}>{button}</Captioned> : button);
  return (
    <div className="remix-bar" data-vertical={vertical || undefined} role="toolbar" aria-label="Try things" aria-orientation={vertical ? 'vertical' : 'horizontal'}>
      {b('Remix', <IconButton aria-label="Remix: new settings, locked ones kept" title="Remix: new settings, locked ones kept" onClick={onRemix}><ShuffleIcon size={18} /></IconButton>)}
      {b('Undo', <IconButton aria-label="Undo" title="Undo" disabled={!canUndo} onClick={onUndo}><UndoIcon size={18} /></IconButton>)}
      {b('Redo', <IconButton aria-label="Redo" title="Redo" disabled={!canRedo} onClick={onRedo}><RedoIcon size={18} /></IconButton>)}
      <Segmented label="Snapshot A or B: two versions to flip between" value={slot} onChange={onSlot} options={[{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }]} />
      {onCopyLink ? b('Link', <IconButton aria-label="Copy a link to this look" title="Copy a link to this look" onClick={onCopyLink}><CopyIcon size={18} /></IconButton>) : null}
      {b('Reset', <IconButton aria-label="Reset every setting" title="Reset every setting" onClick={onReset}><RestoreIcon size={18} /></IconButton>)}
    </div>
  );
}

/** A small lock on a setting: locked, a remix leaves it as it is. */
export function LockToggle({ label, locked, onChange }: { label: string; locked: boolean; onChange: (locked: boolean) => void }) {
  return (
    <IconButton size="sm" className="lock-toggle" pressed={locked} aria-label={`${locked ? 'Unlock' : 'Lock'} ${label}`}
      title={locked ? `${label} is locked: Remix leaves it alone` : `Lock ${label} while you Remix`} onClick={() => onChange(!locked)}>
      {locked ? <LockIcon size={13} /> : <UnlockIcon size={13} />}
    </IconButton>
  );
}

// ---------- loose widgets ----------

export interface DragOutGripProps {
  /** The control's name, as in "Put Zoom on the screen". */
  label: string;
  /** Dropped outside `within` (or Return on the grip): put it on the screen at this point. */
  onOut: (at: { x: number; y: number }) => void;
  /** The panel the control lives in: a drop inside it does nothing. */
  within: () => DOMRect | null;
}

/** A grip on a control: drag it out of its panel to put the control on the screen as a widget. Return or Space on
 *  the grip puts it out too (beside the panel), so it works from the keyboard. */
export function DragOutGrip({ label, onOut, within }: DragOutGripProps) {
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const outside = (x: number, y: number) => { const r = within(); return !r || x < r.left || x > r.right || y < r.top || y > r.bottom; };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not an active pointer */ }
    start.current = { x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => { if (start.current) setGhost({ x: e.clientX, y: e.clientY }); };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const s = start.current; start.current = null; setGhost(null);
    if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6 && outside(e.clientX, e.clientY)) onOut({ x: e.clientX - 20, y: e.clientY - 14 });
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    const r = within();
    onOut(r ? { x: r.left + 12, y: Math.max(8, r.top - 120) } : { x: 24, y: 24 });
  };
  return (
    <>
      <button type="button" className="drag-out-grip" aria-label={`Put ${label} on the screen`} title={`Drag ${label} onto the screen (or press Return)`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setGhost(null); }} onKeyDown={key} onClick={(e) => e.preventDefault()}>
        <svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true">{[3, 7, 11].flatMap((y) => [<circle key={`a${y}`} cx="3" cy={y} r="1.2" />, <circle key={`b${y}`} cx="7" cy={y} r="1.2" />])}</svg>
      </button>
      {ghost && typeof document !== 'undefined' ? createPortal(<div className="drag-out-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">{label}</div>, document.body) : null}
    </>
  );
}

export interface FloatWidgetProps {
  label: string;
  /** Top-left, in px from the top-left of the window. */
  at: { x: number; y: number };
  onMove: (at: { x: number; y: number }) => void;
  /** Put the control back in its panel. */
  onReturn: () => void;
  /** What it must keep off when it lands: the panel, a player bar, the other widgets. */
  avoid?: () => WidgetRect[];
  children: ReactNode;
}

/** One control loose on the screen: a small card with a grip header to move it (arrow keys on the header move it too,
 *  Shift for bigger steps) and a button to send it home. It lands inside the window and off whatever `avoid` names. */
export function FloatWidget({ label, at, onMove, onReturn, avoid, children }: FloatWidgetProps) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const land = (want: { x: number; y: number }) => {
    const r = box.current?.getBoundingClientRect();
    const size = { w: r?.width ?? 200, h: r?.height ?? 80 };
    onMove(placeWidget(want, size, { w: innerWidth, h: innerHeight }, avoid?.() ?? []));
  };
  // keep it on screen when the window changes size, and settle it once it knows its own size
  useEffect(() => { land(at); const f = () => land(at); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [at.x, at.y]);
  const pos = live ?? at;
  return (
    <div ref={box} className="float-widget" role="group" aria-label={`${label}, on the screen`} style={{ left: pos.x, top: pos.y }} data-dragging={live ? '' : undefined}>
      <div className="float-widget-head" tabIndex={0} aria-label={`Move ${label}: drag, or arrow keys`}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; const r = box.current!.getBoundingClientRect(); drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (d) setLive({ x: e.clientX - d.dx, y: e.clientY - d.dy }); }}
        onPointerUp={() => { drag.current = null; if (live) land(live); setLive(null); }}
        onPointerCancel={() => { drag.current = null; setLive(null); }}
        onKeyDown={(e) => {
          const k = e.shiftKey ? 32 : 8, d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
          if (d) { e.preventDefault(); land({ x: at.x + d[0]!, y: at.y + d[1]! }); }
          else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onReturn(); }
        }}>
        <span className="float-widget-title">{label}</span>
        <IconButton size="sm" aria-label={`Put ${label} back in the panel`} title="Back in the panel" onClick={onReturn}><CloseIcon size={12} /></IconButton>
      </div>
      <div className="float-widget-body">{children}</div>
    </div>
  );
}

/** Where a control lives while it is out on the screen: says so, and brings it back. */
export function WidgetHome({ label, onReturn }: { label: string; onReturn: () => void }) {
  return (
    <div className="widget-home">
      <span><b>{label}</b> is on the screen</span>
      <PillButton size="sm" onClick={onReturn}>Bring back</PillButton>
    </div>
  );
}
