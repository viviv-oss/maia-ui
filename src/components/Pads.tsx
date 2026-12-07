// NotePads and PadDock are new in maia-ui (not in merope), on the field and hairline tokens of merope @ snapshot/flow-engine (df1621e). NotePads: a grid of velocity-sensitive pads (default 4 x 4, MIDI notes counted
// up from a base note, the bottom-left pad first, like a drum pad controller). PadDock: puts a panel of pads above,
// below or to the right of a main thing (a keyboard), lets the player drag it between those three docks, and folds it
// to a slim handle. The app owns the notes: it says which are held (from MIDI, computer keys or the pointer, merged)
// and hears every press through `onDown` and `onUp`. Brand-neutral: colours are --np-* variables. Dark only.
import {
  useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode,
} from 'react';

/* ---------- pure helpers (tested) ---------- */

/** The notes of a grid in screen order (top row first, left to right): the base note is the bottom-left pad. */
export function padNotes(rows: number, cols: number, base: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(base + (rows - 1 - r) * cols + c);
  return out;
}

/** Computer keys for a 4 x 4 grid in screen order: 1 2 3 4 / Q W E R / A S D F / Z X C V. */
export const PAD_KEYS_4X4 = '1234qwerasdfzxcv';

/** Pad index (screen order) a computer key plays, or -1. */
export function padKeyIndex(keys: string, key: string): number {
  return key.length === 1 ? keys.indexOf(key.toLowerCase()) : -1;
}

/**
 * Velocity (0.05 to 1) of a touch on a pad. A pen or a touch screen that reports pressure uses it; a mouse (which
 * reports a fixed 0.5 or 0) uses where on the pad it landed: the top edge is soft and the bottom edge is hard.
 * `y` is 0 at the top of the pad and 1 at the bottom.
 */
export function padVelocity(pointerType: string, pressure: number, y: number): number {
  const real = pointerType !== 'mouse' && pressure > 0 && pressure !== 0.5;
  const v = real ? pressure : 0.3 + 0.7 * Math.min(1, Math.max(0, y));
  return Math.round(Math.min(1, Math.max(0.05, v)) * 100) / 100;
}

export type PadPosition = 'above' | 'below' | 'right';
export const PAD_POSITIONS: readonly PadPosition[] = ['above', 'below', 'right'];
export const isPadPosition = (v: unknown): v is PadPosition => PAD_POSITIONS.includes(v as PadPosition);

/** Which dock a point is nearest to inside a box, for dropping a dragged panel: the right third is `right`, else the top or bottom half. */
export function dockAt(x: number, y: number, w: number, h: number): PadPosition {
  if (w > 0 && x / w > 0.66) return 'right';
  return h > 0 && y / h < 0.5 ? 'above' : 'below';
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
/** Live names notes with middle C (60) as C3, so 36, the GM kick, is C1. */
export const padNoteName = (note: number): string => `${NOTE_NAMES[((note % 12) + 12) % 12]}${Math.floor(note / 12) - 2}`;

/* ---------- NotePads ---------- */

export interface PadGridProps {
  /** Group label for screen readers. */
  label?: string;
  rows?: number;
  cols?: number;
  /** MIDI note of the bottom-left pad (default 36). */
  base?: number;
  /** Notes sounding now; those on the grid light up (MIDI in lights pads this way). */
  held: ReadonlySet<number>;
  onDown?: (note: number, velocity: number) => void;
  onUp?: (note: number) => void;
  /** A name for a pad (a drum voice); falls back to the note name. */
  names?: (note: number) => string | undefined;
  /** Computer keys in screen order (`PAD_KEYS_4X4`); leave out for no key map. The keys are shown on the pads. */
  keys?: string;
  className?: string;
  style?: CSSProperties;
}

const TYPING = 'input, select, textarea, [role="slider"], [role="combobox"], [contenteditable]';

export function NotePads({ label = 'Pads', rows = 4, cols = 4, base = 36, held, onDown, onUp, names, keys, className, style }: PadGridProps) {
  const notes = padNotes(rows, cols, base);
  const pointers = useRef(new Map<number, number>());
  const typed = useRef(new Set<number>());
  const fire = useRef({ onDown, onUp });
  fire.current = { onDown, onUp };
  const pad = (e: RPointerEvent): { note: number; y: number } | null => {
    const el = typeof document !== 'undefined' ? (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null) : null;
    const target = el?.closest<HTMLElement>('[data-note]');
    if (!target || !(e.currentTarget as HTMLElement).contains(target)) return null;
    const r = target.getBoundingClientRect();
    return { note: Number(target.dataset.note), y: r.height > 0 ? (e.clientY - r.top) / r.height : 0.5 };
  };
  const down = (e: RPointerEvent) => {
    const p = pad(e);
    if (!p) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, p.note);
    onDown?.(p.note, padVelocity(e.pointerType, e.pressure, p.y));
  };
  const move = (e: RPointerEvent) => {
    const was = pointers.current.get(e.pointerId);
    if (was === undefined) return;
    const p = pad(e);
    if (!p || p.note === was) return;
    onUp?.(was);
    pointers.current.set(e.pointerId, p.note);
    onDown?.(p.note, padVelocity(e.pointerType, e.pressure, p.y));
  };
  const up = (e: RPointerEvent) => {
    const was = pointers.current.get(e.pointerId);
    if (was === undefined) return;
    pointers.current.delete(e.pointerId);
    onUp?.(was);
  };
  const keyDown = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); typed.current.add(n); onDown?.(n, 0.8); }
  };
  const keyUp = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (typed.current.delete(n)) onUp?.(n); }
  };

  // The optional computer-key map. A key held when the map goes away (or the grid leaves) is let go.
  useEffect(() => {
    if (!keys) return;
    const down = new Map<string, number>();
    const kd = (e: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof Element && e.target.closest(TYPING))) return;
      const i = padKeyIndex(keys, e.key);
      const note = i >= 0 ? notes[i] : undefined;
      if (note === undefined || down.has(e.key.toLowerCase())) return;
      e.preventDefault();
      down.set(e.key.toLowerCase(), note);
      fire.current.onDown?.(note, 0.8);
    };
    const ku = (e: globalThis.KeyboardEvent) => {
      const note = down.get(e.key.toLowerCase());
      if (note === undefined) return;
      down.delete(e.key.toLowerCase());
      fire.current.onUp?.(note);
    };
    window.addEventListener('keydown', kd as EventListener);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd as EventListener);
      window.removeEventListener('keyup', ku);
      for (const n of down.values()) fire.current.onUp?.(n);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, rows, cols, base]);

  return (
    <div className={['np-grid', 'play-surface', className].filter(Boolean).join(' ')} style={{ '--np-cols': cols, '--np-rows': rows, ...style } as CSSProperties}
      role="group" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {notes.map((n, i) => {
        const isHeld = held.has(n);
        const name = names?.(n);
        const k = keys && keys[i] ? keys[i]!.toUpperCase() : '';
        return (
          <button key={n} type="button" className="np" data-note={n} data-held={isHeld || undefined} aria-pressed={isHeld}
            aria-label={`${name ?? padNoteName(n)}${name ? `, ${padNoteName(n)}` : ''}${k ? `, key ${k}` : ''}`}
            onKeyDown={(e) => keyDown(e, n)} onKeyUp={(e) => keyUp(e, n)}
            onBlur={() => { if (typed.current.delete(n)) onUp?.(n); }}>
            <span className="np-name" aria-hidden="true">{name ?? padNoteName(n)}</span>
            <span className="np-sub" aria-hidden="true">{name ? padNoteName(n) : ''}{k ? <kbd>{k}</kbd> : null}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- PadDock ---------- */

export interface PadDockProps {
  /** The main thing (a keyboard). */
  children: ReactNode;
  /** The pads (a NotePads, with whatever controls go with it). */
  pads: ReactNode;
  position: PadPosition;
  onPosition: (p: PadPosition) => void;
  collapsed: boolean;
  onCollapsed: (c: boolean) => void;
  /** Title in the pads' header (default "Pads"). */
  title?: string;
  /** Extra controls in the header, next to the dock choice (a base-note stepper). */
  tools?: ReactNode;
  className?: string;
}

const LABEL: Record<PadPosition, string> = { above: 'Above', below: 'Below', right: 'Right' };

export function PadDock({ children, pads, position, onPosition, collapsed, onCollapsed, title = 'Pads', tools, className }: PadDockProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<PadPosition | null>(null);
  const dragging = useRef(false);

  const track = (e: RPointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setDrag(dockAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height));
  };
  const start = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    track(e);
  };
  const end = (e: RPointerEvent) => {
    if (!dragging.current) return;
    dragging.current = false;
    const r = box.current?.getBoundingClientRect();
    if (r && e.type === 'pointerup') onPosition(dockAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height));
    setDrag(null);
  };
  const handleKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const to: Partial<Record<string, PadPosition>> = { ArrowUp: 'above', ArrowDown: 'below', ArrowRight: 'right' };
    const p = to[e.key];
    if (p) { e.preventDefault(); onPosition(p); }
  };

  const panel = collapsed ? (
    <button type="button" className="np-handle" aria-expanded={false} aria-controls={`${id}-panel`} onClick={() => onCollapsed(false)}>
      <span aria-hidden="true">▸</span> {title}
    </button>
  ) : (
    <section className="np-panel" id={`${id}-panel`} aria-label={title}>
      <header className="np-head">
        <button type="button" className="np-grip" aria-label={`Move ${title}: drag to a dock, or use the arrow keys (up for above, down for below, right for right)`}
          onPointerDown={start} onPointerMove={(e) => { if (dragging.current) track(e); }} onPointerUp={end} onPointerCancel={end} onKeyDown={handleKey}>
          <span aria-hidden="true">⠿</span>
        </button>
        <h3 className="np-title">{title}</h3>
        <div className="segmented" role="radiogroup" aria-label={`${title} position`}>
          {PAD_POSITIONS.map((p) => (
            <button key={p} type="button" role="radio" className="segment" aria-checked={p === position} onClick={() => onPosition(p)}>{LABEL[p]}</button>
          ))}
        </div>
        {tools}
        <button type="button" className="np-fold" aria-expanded={true} aria-controls={`${id}-panel`} onClick={() => onCollapsed(true)}>Hide</button>
      </header>
      <div className="np-body">{pads}</div>
    </section>
  );

  return (
    <div ref={box} className={['np-dock', className].filter(Boolean).join(' ')} data-position={position} data-collapsed={collapsed || undefined} data-dragging={drag ? '' : undefined}>
      <div className="np-main">{children}</div>
      {panel}
      {drag && (
        <div className="np-zones" aria-hidden="true">
          {PAD_POSITIONS.map((p) => <div key={p} className="np-zone" data-zone={p} data-hot={p === drag || undefined}>{LABEL[p]}</div>)}
        </div>
      )}
    </div>
  );
}
