// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// HuePicker (17 Dec 2026, for Rakar, the Viviv FX Rack: "easy colour coding" of its modules and groups). A short row of
// colour swatches that acts as one radio group: arrows move and pick, Home and End jump, and an optional Auto swatch
// first means "no colour of its own". New in maia-ui; the colours come from the caller (a page's own palette).
import { type KeyboardEvent, useRef } from 'react';

export interface HuePickerProps {
  /** The spoken name ("Colour of sosos"). */
  label: string;
  /** CSS colours, in order. */
  colors: readonly string[];
  /** The picked index, or -1 for Auto. */
  value: number;
  onChange: (index: number) => void;
  /** Show an Auto swatch first (value -1), with this name ("By Position"). */
  auto?: string;
  /** The colour the Auto swatch shows (what Auto gives now). */
  autoColor?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** The index the arrows and Home/End go to from `at` among `count` choices (from -1 when there's an Auto), or null. Pure. */
export function hueStep(key: string, at: number, count: number, hasAuto: boolean): number | null {
  const first = hasAuto ? -1 : 0, last = count - 1;
  if (key === 'ArrowRight' || key === 'ArrowDown') return at >= last ? first : at + 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return at <= first ? last : at - 1;
  if (key === 'Home') return first;
  if (key === 'End') return last;
  return null;
}

export function HuePicker({ label, colors, value, onChange, auto, autoColor, size = 'sm', className }: HuePickerProps) {
  const root = useRef<HTMLDivElement>(null);
  const has = auto !== undefined;
  const picked = value >= 0 && value < colors.length ? value : has ? -1 : 0;
  const keys = (e: KeyboardEvent) => {
    const next = hueStep(e.key, picked, colors.length, has);
    if (next === null) return;
    e.preventDefault();
    onChange(next);
    root.current?.querySelector<HTMLButtonElement>(`[data-index="${next}"]`)?.focus();
  };
  const swatch = (i: number, color: string, name: string) => (
    <button key={i} type="button" role="radio" className="hue-picker-swatch" data-index={i} data-auto={i < 0 || undefined}
      aria-checked={picked === i} aria-label={name} title={name} tabIndex={picked === i ? 0 : -1}
      style={{ ['--swatch' as string]: color }} onClick={() => onChange(i)} />
  );
  return (
    <div ref={root} role="radiogroup" aria-label={label} className={`hue-picker${className ? ` ${className}` : ''}`} data-size={size} onKeyDown={keys}>
      {has ? swatch(-1, autoColor ?? 'transparent', auto!) : null}
      {colors.map((c, i) => swatch(i, c, `Colour ${i + 1}`))}
    </div>
  );
}
