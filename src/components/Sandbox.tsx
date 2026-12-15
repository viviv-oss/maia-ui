// Sandbox is new in maia-ui (not in merope), on the button and Segmented styles of merope src/styles @
// snapshot/flow-engine (df1621e). Made 14 Dec 2026 for playing with a look's settings like a sandbox (holo-arsenal's dock).
// - History: undo and redo, where changes close together are one step (a drag is one step).
// - flipSnapshot: A and B, two versions to flip between.
// - RemixBar: Remix, Undo, Redo, A/B, Copy link and Reset in one toolbar; LockToggle keeps a setting out of a remix.
// - DragOutGrip and WidgetHome: drag one control out of its panel onto the screen, and the note left at its home. The
//   floating widget it becomes is a compact FloatPanel in a PanelLayer (PanelLayer.tsx), which keeps it on screen and off
//   everything else.

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Captioned, IconButton, PillButton } from './Buttons';
import { Segmented } from './Controls';
import { CopyIcon, LockIcon, RedoIcon, RestoreIcon, ShuffleIcon, UndoIcon, UnlockIcon } from './Icons';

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
  /** 'sm': smaller buttons, for a bar that carries other things too. */
  size?: 'sm';
}

/** Remix, Undo, Redo, A/B, Copy link and Reset: the things you do to a whole look while trying things. */
export function RemixBar({ onRemix, onUndo, onRedo, canUndo, canRedo, slot, onSlot, onCopyLink, onReset, captions = false, vertical = false, size }: RemixBarProps) {
  const i = size === 'sm' ? 15 : 18;
  const b = (word: string, button: ReactNode) => (captions ? <Captioned word={word}>{button}</Captioned> : button);
  return (
    <div className="remix-bar" data-vertical={vertical || undefined} data-size={size} role="toolbar" aria-label="Try things" aria-orientation={vertical ? 'vertical' : 'horizontal'}>
      {b('Remix', <IconButton size={size} aria-label="Remix: new settings, locked ones kept" title="Remix: new settings, locked ones kept" onClick={onRemix}><ShuffleIcon size={i} /></IconButton>)}
      {b('Undo', <IconButton size={size} aria-label="Undo" title="Undo" disabled={!canUndo} onClick={onUndo}><UndoIcon size={i} /></IconButton>)}
      {b('Redo', <IconButton size={size} aria-label="Redo" title="Redo" disabled={!canRedo} onClick={onRedo}><RedoIcon size={i} /></IconButton>)}
      <Segmented label="Snapshot A or B: two versions to flip between" value={slot} onChange={onSlot} options={[{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }]} />
      {onCopyLink ? b('Link', <IconButton size={size} aria-label="Copy a link to this look" title="Copy a link to this look" onClick={onCopyLink}><CopyIcon size={i} /></IconButton>) : null}
      {b('Reset', <IconButton size={size} aria-label="Reset every setting" title="Reset every setting" onClick={onReset}><RestoreIcon size={i} /></IconButton>)}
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
      <button type="button" className="drag-out-grip" data-dragging={ghost ? '' : undefined} aria-label={`Put ${label} on the screen`} title={`Drag ${label} onto the screen (or press Return)`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setGhost(null); }} onKeyDown={key} onClick={(e) => e.preventDefault()}>
        <svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true">{[3, 7, 11].flatMap((y) => [<circle key={`a${y}`} cx="3" cy={y} r="1.2" />, <circle key={`b${y}`} cx="7" cy={y} r="1.2" />])}</svg>
      </button>
      {ghost && typeof document !== 'undefined' ? createPortal(<div className="drag-out-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">{label}</div>, document.body) : null}
    </>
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
