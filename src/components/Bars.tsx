// maia-ui component built here (not in Merope), in Merope's style: BarDraw, a row of bars you draw with the pointer
// (a harmonic spectrum, a step sequence of values, a drawbar set). Style source: the hairlines and fills of
// merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { captureDrag } from '../lib/dragLock';

export interface BarDrawProps {
  /** Names the whole set for a screen reader ("Spectrum A"). */
  label: string;
  /** One value per bar, 0..1. */
  values: readonly number[];
  /** Called with the whole new set while drawing or keying. Without it the bars are read-only. */
  onChange?: (values: number[]) => void;
  /** Called once when a stroke or key press ends (for undo or saving). */
  onCommit?: (values: number[]) => void;
  /** A second set drawn faintly behind (another spectrum to compare with). */
  ghost?: readonly number[];
  /** Bars from this index on are drawn dimmed (switched off, out of range), but still editable. */
  dimFrom?: number;
  /** Each bar's spoken name. Default "Bar n". */
  barLabel?: (index: number) => string;
  /** Each value's spoken text. Default a percentage. */
  format?: (value: number) => string;
  /** Keyboard step. Default 0.01; Shift and Page Up/Down move a tenth. */
  step?: number;
  /** Height in px. Default 120. */
  height?: number;
  /** Any CSS colour for the bars (an app's own colour). */
  color?: string;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Values after a pointer stroke from (i0, v0) to (i1, v1): every bar between is set along the line, so a fast
 *  stroke leaves no gaps. Exported for tests and for pages that draw their own. */
export function strokeBars(values: readonly number[], i0: number, v0: number, i1: number, v1: number): number[] {
  const out = values.slice();
  const n = out.length;
  if (!n) return out;
  const a = Math.min(n - 1, Math.max(0, i0)), b = Math.min(n - 1, Math.max(0, i1));
  if (a === b) { out[b] = clamp01(v1); return out; }
  const dir = b > a ? 1 : -1;
  for (let i = a; i !== b + dir; i += dir) out[i] = clamp01(v0 + ((v1 - v0) * (i - a)) / (b - a));
  return out;
}

/** A row of bars drawn with the pointer: press and drag across to draw a shape. One tab stop; Left and Right move
 *  between bars, Up and Down change the focused bar (Shift or Page Up/Down a tenth), Home and End set it to off or
 *  full. Each bar is a `role="slider"` with its own name and value text. */
export function BarDraw({ label, values, onChange, onCommit, ghost, dimFrom, barLabel, format = pct, step = 0.01, height = 120, color }: BarDrawProps) {
  const field = useRef<HTMLDivElement>(null);
  const last = useRef<[number, number] | null>(null);
  const live = useRef<number[]>([]);
  const [focus, setFocus] = useState(0);
  const readOnly = !onChange;
  const n = values.length;
  const name = barLabel ?? ((i: number) => `Bar ${i + 1}`);

  const at = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const r = field.current!.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * n);
    return [Math.min(n - 1, Math.max(0, i)), clamp01(1 - (e.clientY - r.top) / Math.max(1, r.height))];
  };
  const draw = (e: PointerEvent<HTMLDivElement>) => {
    if (!onChange || !last.current) return;
    const [i, v] = at(e);
    const [i0, v0] = last.current;
    live.current = strokeBars(live.current, i0, v0, i, v);
    last.current = [i, v];
    onChange(live.current);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!onChange || e.button !== 0) return;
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
    const to = Math.min(n - 1, Math.max(0, i));
    setFocus(to);
    field.current?.querySelector<HTMLElement>(`[data-bar="${to}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const big = 0.1;
    const v = values[focus] ?? 0;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft': e.preventDefault(); moveTo(focus - 1); return;
      case 'ArrowRight': e.preventDefault(); moveTo(focus + 1); return;
      case 'ArrowUp': next = v + (e.shiftKey ? big : step); break;
      case 'ArrowDown': next = v - (e.shiftKey ? big : step); break;
      case 'PageUp': next = v + big; break;
      case 'PageDown': next = v - big; break;
      case 'Home': next = 0; break;
      case 'End': next = 1; break;
      default: return;
    }
    e.preventDefault();
    if (!onChange) return;
    const out = values.slice();
    out[focus] = clamp01(Number(next.toFixed(6)));
    onChange(out);
    onCommit?.(out);
  };

  return (
    <div ref={field} className="bar-draw" role="group" aria-label={label} aria-readonly={readOnly || undefined}
      data-readonly={readOnly || undefined}
      style={{ '--bars': n, '--bar-height': `${height}px`, ...(color ? { '--bar-on': color } : {}) } as CSSProperties}
      onPointerDown={down} onPointerMove={draw} onPointerUp={up} onPointerCancel={up} onKeyDown={onKey}>
      {values.map((v, i) => (
        <span key={i} className="bar-draw-cell" data-dim={dimFrom !== undefined && i >= dimFrom ? true : undefined}>
          {ghost && ghost[i] !== undefined ? <span className="bar-draw-ghost" style={{ '--bar-level': clamp01(ghost[i]!) } as CSSProperties} /> : null}
          <span
            className="bar-draw-bar"
            role="slider"
            data-bar={i}
            tabIndex={i === focus ? 0 : -1}
            aria-label={name(i)}
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={Number(clamp01(v).toFixed(4))}
            aria-valuetext={format(clamp01(v))}
            aria-orientation="vertical"
            aria-disabled={readOnly || undefined}
            style={{ '--bar-level': clamp01(v) } as CSSProperties}
            onFocus={() => setFocus(i)}
          />
        </span>
      ))}
    </div>
  );
}
