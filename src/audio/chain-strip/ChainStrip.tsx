// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// maia-ui ChainStrip (17 Dec 2026, for ozo's Voxov vocal strip). A fixed set of modules side by side in signal order,
// left to right, each a column with its name, an On switch, an optional reduction readout and its controls. Drag a
// column by its head to put it elsewhere in the chain (the others make room as it moves); Alt+Left and Alt+Right move
// the focused one by a place. The order is the parent's: ChainStrip only says the new one (onReorder).
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { captureDrag } from '../../lib/dragLock';

/** A list with one item moved from `from` to `to` (both clamped); the same list back when nothing moves. */
export function chainMove<T>(list: readonly T[], from: number, to: number): T[] {
  const n = list.length;
  const a = Math.max(0, Math.min(n - 1, Math.round(from))), b = Math.max(0, Math.min(n - 1, Math.round(to)));
  const out = [...list];
  if (a === b || n < 2) return out;
  const [x] = out.splice(a, 1);
  out.splice(b, 0, x!);
  return out;
}

/**
 * Where a dragged column lands: `lefts` and `widths` are every column's resting place (in order), `from` the dragged
 * one, `dx` how far it has moved. It takes the place of the last column whose middle its own middle has passed.
 */
export function chainDropIndex(lefts: readonly number[], widths: readonly number[], from: number, dx: number): number {
  const mid = (lefts[from] ?? 0) + (widths[from] ?? 0) / 2 + dx;
  let to = from;
  for (let i = 0; i < lefts.length; i++) {
    if (i === from) continue;
    const m = lefts[i]! + widths[i]! / 2;
    if (i < from && mid < m) { to = Math.min(to, i); }
    if (i > from && mid > m) { to = Math.max(to, i); }
  }
  return to;
}

/** How far (px) column i shifts to make room while `from` is dragged to `to`; `step` is the dragged column's width plus the gap. */
export function chainShift(i: number, from: number, to: number, step: number): number {
  if (i === from || from === to) return 0;
  if (from < to && i > from && i <= to) return -step;
  if (from > to && i >= to && i < from) return step;
  return 0;
}

/** A reduction as the head says it ("-3.2"), or blank under 0.05 dB. */
export function chainGrText(db: number): string {
  return Number.isFinite(db) && db >= 0.05 ? `-${db.toFixed(1)}` : '';
}

export interface ChainStripItem {
  key: string;
  name: string;
  on: boolean;
  onToggle?: (on: boolean) => void;
  /** Gain reduction now (dB, positive): a small readout and bar in the head. */
  reduction?: number;
  /** In the head, after the name (a Listen button). */
  extra?: ReactNode;
  /** Its controls, stacked in the column. */
  children?: ReactNode;
}

export interface ChainStripProps {
  /** The modules in signal order. */
  items: readonly ChainStripItem[];
  /** The new order (keys), after a drag or a key press. */
  onReorder?: (keys: string[]) => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface Drag { from: number; to: number; dx: number; x0: number; lefts: number[]; widths: number[]; step: number }

/** Modules side by side in signal order; drag a head to reorder. */
export function ChainStrip(p: ChainStripProps) {
  const cols = useRef<(HTMLElement | null)[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const keys = p.items.map((it) => it.key);
  const reorder = (from: number, to: number) => { if (from !== to) p.onReorder?.(chainMove(keys, from, to)); };

  const down = (i: number) => (e: PointerEvent<HTMLElement>) => {
    if (!p.onReorder || e.button !== 0 || (e.target as Element).closest('button')) return;
    const rects = cols.current.map((c) => c?.getBoundingClientRect());
    const lefts = rects.map((r) => r?.left ?? 0), widths = rects.map((r) => r?.width ?? 0);
    const gap = lefts.length > 1 ? Math.max(0, (lefts[1] ?? 0) - (lefts[0] ?? 0) - (widths[0] ?? 0)) : 0;
    let d: Drag = { from: i, to: i, dx: 0, x0: e.clientX, lefts, widths, step: (widths[i] ?? 0) + gap };
    setDrag(d);
    const el = e.currentTarget;
    const move = (ev: globalThis.PointerEvent) => {
      const dx = ev.clientX - d.x0;
      d = { ...d, dx, to: chainDropIndex(d.lefts, d.widths, d.from, dx) };
      setDrag(d);
    };
    el.addEventListener('pointermove', move);
    captureDrag(e, {
      onRelease: () => {
        el.removeEventListener('pointermove', move);
        setDrag(null);
        reorder(d.from, d.to);
      },
    });
  };

  const key = (i: number) => (e: KeyboardEvent<HTMLElement>) => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const to = i + (e.key === 'ArrowLeft' ? -1 : 1);
    if (to < 0 || to >= keys.length) return;
    reorder(i, to);
    requestAnimationFrame(() => cols.current[to]?.querySelector<HTMLElement>('.chain-strip-head')?.focus());
  };

  return (
    <div className={`chain-strip${p.className ? ` ${p.className}` : ''}`} role="list" aria-label={p.label ?? 'Chain'} style={p.style}
      data-dragging={drag ? '' : undefined}>
      {p.items.map((it, i) => {
        const shift = drag ? (i === drag.from ? drag.dx : chainShift(i, drag.from, drag.to, drag.step)) : 0;
        const gr = chainGrText(it.reduction ?? 0);
        return (
          <section key={it.key} ref={(el) => { cols.current[i] = el; }} className="chain-strip-col" role="listitem"
            aria-label={`${i + 1}: ${it.name}`} data-off={it.on ? undefined : ''} data-lifted={drag?.from === i ? '' : undefined}
            style={shift ? { transform: `translateX(${shift}px)` } : undefined}>
            <div className="chain-strip-head" tabIndex={p.onReorder ? 0 : -1} aria-roledescription="movable module"
              aria-label={`${it.name}, place ${i + 1} of ${keys.length}${p.onReorder ? '. Alt+Left or Alt+Right to move' : ''}`}
              onPointerDown={down(i)} onKeyDown={key(i)}>
              <button type="button" className="chain-strip-power" role="switch" aria-checked={it.on} aria-label={`${it.name} On`}
                disabled={!it.onToggle} onClick={() => it.onToggle?.(!it.on)} />
              <b className="chain-strip-name">{it.name}</b>
              <span className="chain-strip-gap" />
              {it.extra}
              {it.reduction !== undefined ? (
                <span className="chain-strip-gr" title="Gain reduction" aria-label={`Reduction ${gr || '0'} dB`}>
                  <span className="chain-strip-gr-bar" style={{ width: `${Math.min(100, ((it.reduction ?? 0) / 18) * 100)}%` }} />
                  <span className="chain-strip-gr-text">{gr}</span>
                </span>
              ) : null}
            </div>
            <div className="chain-strip-body">{it.children}</div>
          </section>
        );
      })}
    </div>
  );
}
