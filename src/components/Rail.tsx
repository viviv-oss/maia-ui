// Rail controls are new in maia-ui (not in merope @ snapshot/flow-engine), on its hairline and ink tokens.
// Made 7 Dec 2026: the pieces that make a side rail controllable. A ResizeHandle for its
// edge (drag, keys, a collapse-to-icons snap at the narrow end, double-click resets), a FoldGroup for each heading
// (chevron, controlled open state), a PinButton (a toggle that rests hidden until its row is hovered or focused) and a
// ReorderList (drag rows, or Alt+arrows from the keyboard). The app owns every value and saves it where it likes.
// Brand-neutral: colours, radii and motion come from the tokens.
import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { ChevronUpIcon, type IconProps } from './Icons';
import { captureDrag } from '../lib/dragLock';

/* ---------- ResizeHandle ---------- */

export interface WidthBounds {
  /** Narrowest width with labels. */
  min: number;
  max: number;
  /** The icons-only width. Omit for no collapse. */
  collapsed?: number;
  /** Below this width a drag snaps to `collapsed`. Default: halfway between `collapsed` and `min`. */
  snap?: number;
}

/** Where a raw width settles: inside [min, max], or `collapsed` when it falls under the snap line. */
export function resizeWidth(raw: number, b: WidthBounds): number {
  if (!Number.isFinite(raw)) return b.min;
  if (b.collapsed !== undefined) {
    const snap = b.snap ?? (b.collapsed + b.min) / 2;
    if (raw < snap) return b.collapsed;
  }
  return Math.round(Math.min(b.max, Math.max(b.min, raw)));
}

/** The width a key moves the handle to, or null when the key does nothing. `edge` is the side the handle sits on:
 *  for a left rail ('right') ArrowRight widens. Arrows 8 px (Shift 32 px); stepping under `min` collapses and stepping
 *  out of collapsed goes to `min`; Home is the narrowest (collapsed when allowed), End the widest, Enter the default. */
export function resizeKey(key: string, width: number, b: WidthBounds, fallback: number, shift = false, edge: 'left' | 'right' = 'right'): number | null {
  const step = shift ? 32 : 8;
  const grow = edge === 'right' ? 'ArrowRight' : 'ArrowLeft';
  const shrink = edge === 'right' ? 'ArrowLeft' : 'ArrowRight';
  const isCollapsed = b.collapsed !== undefined && width <= b.collapsed;
  if (key === grow) return isCollapsed ? b.min : resizeWidth(width + step, { ...b, collapsed: undefined });
  if (key === shrink) {
    if (isCollapsed) return width;
    if (width - step < b.min) return b.collapsed ?? b.min;
    return resizeWidth(width - step, b);
  }
  if (key === 'Home') return b.collapsed ?? b.min;
  if (key === 'End') return b.max;
  if (key === 'Enter') return fallback;
  return null;
}

export interface ResizeHandleProps {
  /** What it resizes, e.g. "Sidebar": the handle is named "Resize Sidebar". */
  label: string;
  width: number;
  onWidth: (width: number) => void;
  bounds: WidthBounds;
  /** Where Enter and a double-click put it back. */
  defaultWidth: number;
  /** Which edge of the panel it sits on. Default 'right' (a left-hand rail). */
  edge?: 'left' | 'right';
  /** Called when a drag starts and ends (an app may pause transitions while dragging). */
  onDragging?: (dragging: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

/** A focusable vertical separator for a panel's edge. Drag it, or use the arrows (Shift for big steps), Home, End;
 *  Enter or a double-click resets. Under `bounds.snap` it collapses to `bounds.collapsed` (icons only). */
export function ResizeHandle({ label, width, onWidth, bounds, defaultWidth, edge = 'right', onDragging, className, style }: ResizeHandleProps) {
  const start = useRef<{ x: number; w: number } | null>(null);
  const isCollapsed = bounds.collapsed !== undefined && width <= bounds.collapsed;
  const end = () => { if (start.current) { start.current = null; onDragging?.(false); } };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s) return;
    const dx = (e.clientX - s.x) * (edge === 'right' ? 1 : -1);
    const next = resizeWidth(s.w + dx, bounds);
    if (next !== width) onWidth(next);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = resizeKey(e.key, width, bounds, defaultWidth, e.shiftKey, edge);
    if (n === null) return;
    e.preventDefault();
    if (n !== width) onWidth(n);
  };
  return (
    <div className={`resize-handle${className ? ` ${className}` : ''}`} data-edge={edge} data-collapsed={isCollapsed || undefined} style={style}
      role="separator" tabIndex={0} aria-label={`Resize ${label}`} aria-orientation="vertical"
      aria-valuemin={bounds.collapsed ?? bounds.min} aria-valuemax={bounds.max} aria-valuenow={Math.round(width)}
      aria-valuetext={isCollapsed ? `${label} collapsed to icons` : `${Math.round(width)} pixels`}
      onKeyDown={key} onDoubleClick={() => onWidth(defaultWidth)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        start.current = { x: e.clientX, w: width };
        captureDrag(e);
        onDragging?.(true);
      }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <span aria-hidden="true" />
    </div>
  );
}

/* ---------- FoldGroup ---------- */

export interface FoldGroupProps {
  /** Plain text: the heading button's name. */
  title: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** Shown after the title (a count, a badge). */
  meta?: ReactNode;
  /** Hide the heading (an icons-only rail) and always show the body. */
  bare?: boolean;
  className?: string;
  children: ReactNode;
}

/** A group with a heading that folds it: a button with a chevron (aria-expanded, aria-controls), controlled from the
 *  app so it can save the state and open a group itself. A folded body is hidden and inert. */
export function FoldGroup({ title, open, onOpen, meta, bare = false, className, children }: FoldGroupProps) {
  const id = useId();
  const shown = bare || open;
  return (
    <div className={`fold-group${className ? ` ${className}` : ''}`} data-open={shown} data-bare={bare || undefined}>
      {!bare && (
        <button type="button" className="fold-group-head" aria-expanded={open} aria-controls={id} onClick={() => onOpen(!open)}>
          <span className="fold-group-chevron" aria-hidden="true"><ChevronUpIcon size={10} /></span>
          <span className="fold-group-title">{title}</span>
          {meta ? <span className="fold-group-meta">{meta}</span> : null}
        </button>
      )}
      <div className="fold-group-body" id={id} role="group" aria-label={title} hidden={!shown}>{children}</div>
    </div>
  );
}

/* ---------- PinButton ---------- */

export function PinIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
  const { size = 16, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.7}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5Z" />
      <path d="M12 14v6" fill="none" />
    </svg>
  );
}

export interface PinButtonProps {
  /** What it pins, e.g. "Library": the button is named "Pin Library" or "Unpin Library". */
  label: string;
  pinned: boolean;
  onPin: (pinned: boolean) => void;
  /** Rest hidden until its row (any ancestor with the class `pin-host`) is hovered or holds focus. Default true. A
   *  pinned button, and every one on a touch screen, always shows. */
  reveal?: boolean;
  /** Keep it out of the Tab order (when the row offers pinning another way, like a context menu). */
  tabIndex?: number;
  className?: string;
}

/** A small toggle that pins or unpins a row. */
export function PinButton({ label, pinned, onPin, reveal = true, tabIndex, className }: PinButtonProps) {
  return (
    <button type="button" className={`pin-button${reveal ? ' pin-button-reveal' : ''}${className ? ` ${className}` : ''}`} aria-pressed={pinned}
      aria-label={`${pinned ? 'Unpin' : 'Pin'} ${label}`} title={`${pinned ? 'Unpin' : 'Pin'} ${label}`} tabIndex={tabIndex}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPin(!pinned); }}>
      <PinIcon size={13} filled={pinned} />
    </button>
  );
}

/* ---------- ReorderList ---------- */

/** A copy of `list` with the item at `from` moved to `to` (both clamped). */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const out = list.slice();
  if (from < 0 || from >= out.length) return out;
  const t = Math.max(0, Math.min(out.length - 1, to));
  const [x] = out.splice(from, 1);
  out.splice(t, 0, x);
  return out;
}

/** Where Alt+ArrowUp/Down (or Alt+Home/End) moves the item at `index`, or null. */
export function reorderKey(key: string, alt: boolean, index: number, length: number): number | null {
  if (!alt) return null;
  if (key === 'ArrowUp') return index > 0 ? index - 1 : null;
  if (key === 'ArrowDown') return index < length - 1 ? index + 1 : null;
  if (key === 'Home') return index > 0 ? 0 : null;
  if (key === 'End') return index < length - 1 ? length - 1 : null;
  return null;
}

export interface ReorderListProps {
  label: string;
  ids: readonly string[];
  onReorder: (ids: string[]) => void;
  /** Each item's spoken name, for the announcement after a move. */
  nameOf: (id: string) => string;
  render: (id: string) => ReactNode;
  className?: string;
}

const DRAG_TYPE = 'application/x-maia-reorder';

/** A list whose rows drag to a new place. From the keyboard: focus anything in a row and press Alt+ArrowUp or
 *  Alt+ArrowDown (Alt+Home, Alt+End); focus stays on the moved row and a polite live region says where it went. */
export function ReorderList({ label, ids, onReorder, nameOf, render, className }: ReorderListProps) {
  const listId = useId();
  const root = useRef<HTMLUListElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<{ id: string; after: boolean } | null>(null);
  const [said, setSaid] = useState('');
  const refocus = useRef<string | null>(null);
  useEffect(() => {
    const id = refocus.current;
    if (!id || !root.current) return;
    refocus.current = null;
    const row = root.current.querySelector<HTMLElement>(`[data-reorder-id="${CSS.escape(id)}"]`);
    row?.querySelector<HTMLElement>('a, button, [tabindex]')?.focus();
  }, [ids]);
  const move = (from: number, to: number, focus: boolean) => {
    if (from === to) return;
    const next = moveItem(ids, from, to);
    if (focus) refocus.current = ids[from];
    onReorder(next);
    setSaid(`${nameOf(ids[from])} moved to ${next.indexOf(ids[from]) + 1} of ${next.length}`);
  };
  const end = () => { setDragging(null); setOver(null); };
  return (
    <>
      <ul ref={root} className={`reorder-list${className ? ` ${className}` : ''}`} aria-label={label} aria-describedby={`${listId}-hint`}>
        {ids.map((id, i) => (
          <li key={id} className="reorder-item" data-reorder-id={id} draggable
            data-dragging={dragging === id || undefined}
            data-over={over?.id === id && dragging !== id ? (over.after ? 'after' : 'before') : undefined}
            onDragStart={(e: DragEvent<HTMLLIElement>) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData(DRAG_TYPE, id);
              setDragging(id);
            }}
            onDragOver={(e) => {
              if (!dragging) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              const b = e.currentTarget.getBoundingClientRect();
              const after = e.clientY > b.top + b.height / 2;
              if (over?.id !== id || over.after !== after) setOver({ id, after });
            }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null) && over?.id === id) setOver(null); }}
            onDrop={(e) => {
              e.preventDefault();
              const from = dragging ? ids.indexOf(dragging) : -1;
              if (from >= 0 && over) {
                let to = ids.indexOf(over.id) + (over.after ? 1 : 0);
                if (from < to) to -= 1;
                move(from, to, false);
              }
              end();
            }}
            onDragEnd={end}
            onKeyDown={(e) => {
              const to = reorderKey(e.key, e.altKey, i, ids.length);
              if (to === null) return;
              e.preventDefault();
              e.stopPropagation();
              move(i, to, true);
            }}>
            {render(id)}
          </li>
        ))}
      </ul>
      <span id={`${listId}-hint`} className="visually-hidden">Drag to reorder, or press Alt with the up and down arrows.</span>
      <span className="visually-hidden" aria-live="polite">{said}</span>
    </>
  );
}
