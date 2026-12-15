// maia-ui form controls. Toggle and Slider: merope src/ui/Controls.tsx @ snapshot/flow-engine (df1621e).
// TextField, SearchField, Chip: merope prefs.css / player.css markup. Select, Segmented, NumberField, XYPad, OrbitView:
// new in maia-ui.
// Slider gained (new here) fine Shift+drag, double-click reset, big steps and a vertical form.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useEffectLayer, useReducedMotion } from './Effects';
import { ChevronUpIcon, SearchIcon } from './Icons';
import { PanelPortal } from './PanelPortal';
import { inside } from '../inside';
import { HardwareSlider, steady } from './HardwareSlider';

export interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, description, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      className="toggle-row"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-copy">
        <span className="toggle-label">{label}</span>
        {description ? <span className="toggle-description">{description}</span> : null}
      </span>
      <span className="switch" data-on={checked} aria-hidden="true">
        <span className="switch-knob" />
      </span>
    </button>
  );
}

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** The shown value; also read to screen readers. Defaults to the number. */
  display?: string;
  onChange: (value: number) => void;
  /** Double-click resets to this. */
  defaultValue?: number;
  orientation?: 'horizontal' | 'vertical';
  /** Hide the label row (the slider is still named). */
  hideLabel?: boolean;
  disabled?: boolean;
  /** 'line' (default): Merope's hairline slider on a native range. 'hardware': the slider made the Dial's way (a glowing
   *  fill along a recessed groove, a raised thumb), drawn by HardwareSlider; `effects` doesn't apply to it. */
  look?: 'line' | 'hardware';
  /** Hardware look: fill from this value instead of from min (a pan, a detune). */
  origin?: number;
  /** Effect layer on the fill while dragged (needs an EffectsProvider). Default true. */
  effects?: boolean;
}

/** The value a key moves a slider to, or null when the key isn't a slider key. Shared by Slider, Knob and Fader:
 *  arrows step, Shift+arrows and PageUp/PageDown move a tenth, Home/End go to the ends. */
export function keyStep(key: string, shift: boolean, value: number, min: number, max: number, step: number): number | null {
  const big = Math.max(step, (max - min) / 10);
  const c = (v: number) => Math.min(max, Math.max(min, v));
  switch (key) {
    case 'ArrowUp': case 'ArrowRight': return c(value + (shift ? big : step));
    case 'ArrowDown': case 'ArrowLeft': return c(value - (shift ? big : step));
    case 'PageUp': return c(value + big);
    case 'PageDown': return c(value - big);
    case 'Home': return min;
    case 'End': return max;
    default: return null;
  }
}

/** Merope's hairline slider (a native range, so it works everywhere), plus: Shift+drag for ten-times-finer moves,
 *  double-click to reset, Shift+arrows for big steps, and a vertical form. */
function SliderBody({
  label,
  value,
  min,
  max,
  step = 0.05,
  display,
  onChange,
  defaultValue,
  orientation = 'horizontal',
  hideLabel = false,
  disabled,
  effects = true,
  look = 'line',
  origin,
}: SliderProps) {
  if (look === 'hardware') return <HardwareSlider label={label} value={value} min={min} max={max} step={step} display={display} onChange={onChange}
    defaultValue={defaultValue} orientation={orientation} hideLabel={hideLabel} disabled={disabled} origin={origin} />;
  return <LineSlider label={label} value={value} min={min} max={max} step={step} display={display} onChange={onChange}
    defaultValue={defaultValue} orientation={orientation} hideLabel={hideLabel} disabled={disabled} effects={effects} />;
}

/** A slider, the native range (look="line") or HardwareSlider (look="hardware"). Re-renders only when what it shows
 *  changes, so a ControlGrid of them stays smooth while one moves (steady). */
export const Slider = steady(SliderBody, 'Slider');

function LineSlider({ label, value, min, max, step = 0.05, display, onChange, defaultValue, orientation = 'horizontal', hideLabel = false, disabled, effects = true }: SliderProps) {
  const fine = useRef<{ at: number; v: number; size: number } | null>(null);
  const host = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  useEffectLayer(host, 'fill', { value: (value - min) / (max - min || 1), active }, effects && orientation === 'horizontal');
  const snap = (v: number) => Math.min(max, Math.max(min, Number((Math.round((v - min) / step) * step + min).toFixed(6))));
  const vertical = orientation === 'vertical';
  const shown = display ?? String(value);
  const onDown = (e: PointerEvent<HTMLInputElement>) => {
    if (!e.shiftKey || disabled) return;
    // Shift+drag: take over from the native thumb and move a tenth as far.
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    fine.current = { at: vertical ? e.clientY : e.clientX, v: value, size: (vertical ? box.height : box.width) || 1 };
  };
  const onMove = (e: PointerEvent<HTMLInputElement>) => {
    const f = fine.current;
    if (!f) return;
    const pos = vertical ? e.clientY : e.clientX;
    const d = ((vertical ? f.at - pos : pos - f.at) / f.size) * (max - min) * (e.shiftKey ? 0.1 : 1);
    f.at = pos;
    f.v = Math.min(max, Math.max(min, f.v + d));
    const n = snap(f.v);
    if (n !== value) onChange(n);
  };
  const onUp = () => {
    fine.current = null;
  };
  const cls = ['slider-row', vertical && 'vertical', hideLabel && 'bare'].filter(Boolean).join(' ');
  return (
    <label className={cls} data-disabled={disabled || undefined}>
      {hideLabel ? null : (
        <span className="slider-head">
          <span className="slider-label">{label}</span>
          <span className="slider-value">{shown}</span>
        </span>
      )}
      <span className="slider-input" ref={host}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        aria-valuetext={shown}
        aria-orientation={vertical ? 'vertical' : undefined}
        onChange={(event) => {
          if (!fine.current) onChange(Number(event.target.value));
        }}
        onPointerDown={(e) => {
          setActive(true);
          onDown(e);
        }}
        onPointerMove={onMove}
        onPointerUp={() => {
          setActive(false);
          onUp();
        }}
        onPointerCancel={() => {
          setActive(false);
          onUp();
        }}
        onDoubleClick={() => {
          if (defaultValue !== undefined && !disabled) onChange(defaultValue);
        }}
        onKeyDown={(e) => {
          if (!e.shiftKey && e.key !== 'PageUp' && e.key !== 'PageDown') return;
          const next = keyStep(e.key, e.shiftKey, value, min, max, step);
          if (next === null) return;
          e.preventDefault();
          onChange(snap(next));
        }}
      />
      </span>
    </label>
  );
}

export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** 'caps' (default): the small upper-case label. 'control': the label of a Stepper, Select or Slider (sentence case,
   *  control-label size, no top margin), for a text field in a row of those controls so the labels match. */
  labelStyle?: 'caps' | 'control';
}

export function TextField({ label, value, onChange, placeholder, labelStyle = 'caps' }: TextFieldProps) {
  return (
    <label className="text-field" data-label={labelStyle === 'control' ? 'control' : undefined}>
      <span>{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

export function SearchField({ value, onChange, placeholder = 'Search', label = 'Search' }: SearchFieldProps) {
  return (
    <label className="search-field">
      <SearchIcon size={14} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export interface ChipProps {
  label: string;
  count?: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function Chip({ label, count, active = false, onClick }: ChipProps) {
  return (
    <button type="button" className="chip" data-active={active} aria-pressed={active} onClick={onClick}>
      {label}
      {count !== undefined ? <span>{count}</span> : null}
    </button>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <div className="chip-row">{children}</div>;
}

export interface Option<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  /** row: label left, select right (Merope's prefs). stack: label above. bare: no visible label (still named). */
  layout?: 'row' | 'stack' | 'bare';
  disabled?: boolean;
  /** Hover text. */
  title?: string;
  /** Stretch the select to the row's width. */
  wide?: boolean;
}

/** A select in a hairline pill whose list is maia-ui's own (no native menu on any device): a themed list beside the
 *  pill that opens in whichever direction fits, shifts to stay on screen, and scrolls when it is long. Keys as a native
 *  select: Up/Down, Home/End and typing a letter move, Enter or Space picks, Escape and Tab close; on the closed pill,
 *  Up and Down open it. One quiet focus ring, only for the keyboard. */
export function Select<T extends string>({ label, value, options, onChange, layout = 'row', disabled, title, wide = false }: SelectProps<T>) {
  const id = useId(), listId = `${id}-list`, labelId = `${id}-label`;
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  const [active, setActive] = useState(at);
  const current = options[at];
  const usable = (i: number) => !!options[i] && !options[i].disabled;
  const step = (from: number, way: 1 | -1) => { for (let i = from + way; i >= 0 && i < options.length; i += way) if (usable(i)) return i; return from; };
  const show = () => { if (disabled) return; setActive(at); setOpen(true); };
  const close = (refocus = true) => { setOpen(false); if (refocus) trigger.current?.focus({ preventScroll: true }); };
  const pick = (i: number) => { if (!usable(i)) return; if (options[i].value !== value) onChange(options[i].value); close(); };
  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const down = (e: Event) => { if (!inside(e, trigger.current, list.current)) setOpen(false); };
    addEventListener('pointerdown', down, true);
    return () => removeEventListener('pointerdown', down, true);
  }, [open]);
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView?.({ block: 'nearest' }); }, [open, active]);
  const typeAhead = (key: string) => {
    const t = typed.current, now = Date.now();
    t.text = (now - t.at > 700 ? '' : t.text) + key.toLowerCase(); t.at = now;
    const from = t.text.length === 1 ? active + 1 : active;
    for (let k = 0; k < options.length; k++) { const i = (from + k) % options.length; if (usable(i) && options[i].label.toLowerCase().startsWith(t.text)) return i; }
    return -1;
  };
  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); setActive(step(active, k === 'ArrowDown' ? 1 : -1)); }
    else if (k === 'Home' || k === 'End') { e.preventDefault(); setActive(k === 'Home' ? step(-1, 1) : step(options.length, -1)); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(active); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (k === 'Tab') close(false);
    else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { const i = typeAhead(k); if (i >= 0) setActive(i); }
  };
  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(); }
  };
  return (
    <div className={`select-row ${layout}${wide ? ' wide' : ''}`} title={title}>
      <label id={labelId} htmlFor={id} className={layout === 'bare' ? 'visually-hidden' : undefined}>{label}</label>
      <span className="select-wrap">
        <button ref={trigger} id={id} type="button" className="select-trigger" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
          aria-labelledby={`${labelId} ${id}`} onClick={() => (open ? close() : show())} onKeyDown={onTriggerKey}>
          <span className="select-value">{current?.label ?? ''}</span>
        </button>
        <ChevronUpIcon size={12} />
      </span>
      <PanelPortal open={open} anchor={trigger} panelRef={list} id={listId} role="listbox" label={label} className="select-list" fit maxHeight={340} prefer="below"
        width={Math.max(160, trigger.current?.offsetWidth ?? 160)}
        panelProps={{ tabIndex: -1, 'aria-activedescendant': `${id}-o${active}`, onKeyDown: onListKey, style: undefined }}>
        {options.map((o, i) => (
          <div key={o.value} id={`${id}-o${i}`} data-i={i} role="option" aria-selected={i === at} aria-disabled={o.disabled || undefined}
            className="select-option" data-active={i === active || undefined}
            onPointerMove={() => { if (usable(i) && i !== active) setActive(i); }} onClick={() => pick(i)}>
            {o.label}
          </div>
        ))}
      </PanelPortal>
    </div>
  );
}

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  wide?: boolean;
  /** Show the label above the segments (a form row: label, then the choice), with the same rhythm as the other rows. */
  showLabel?: boolean;
}

export function Segmented<T extends string>({ label, value, options, onChange, wide = false, showLabel = false }: SegmentedProps<T>) {
  const group = (
    <div className={wide ? 'segmented wide' : 'segmented'} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className="segment"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
  if (!showLabel) return group;
  return (
    <div className="segmented-row">
      <span className="segmented-label" aria-hidden="true">{label}</span>
      {group}
    </div>
  );
}

export interface NumberFieldProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  /** Sits to the right of the input, e.g. a Shuffle pill. */
  action?: ReactNode;
}

/** A labelled number input. Ignores non-numbers so a half-typed value never reaches onChange. */
export function NumberField({ label, value, min, max, step = 1, onChange, action }: NumberFieldProps) {
  const id = useId();
  return (
    <div className="slider-row">
      <span className="slider-head">
        <label className="slider-label" htmlFor={id}>
          {label}
        </label>
        <span className="slider-value">{value}</span>
      </span>
      <div className="number-field">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => {
            const n = event.currentTarget.valueAsNumber;
            if (Number.isFinite(n)) onChange(Math.trunc(n));
          }}
        />
        {action}
      </div>
    </div>
  );
}

export interface XYMark {
  id: string;
  label: string;
  /** 0..1 from left to right. */
  x: number;
  /** 0..1 from bottom to top. */
  y: number;
  /** 0..1: how present the mark is (fades and scales; 0 is gone). Default 1. See `zoomMarks` for semantic zoom. */
  presence?: number;
  /** 'parent' marks are larger and brighter; 'child' marks smaller. Default: neither. */
  tier?: 'parent' | 'child';
  /** false hides the label but keeps the dot (collision avoidance). Default true. */
  showLabel?: boolean;
  /** 0..1 how visited (a soft glow behind the dot; a fog of war). Default: none. */
  heat?: number;
  /** A loved spot: a small star by the dot. */
  loved?: boolean;
}

export interface XYPadProps {
  label: string;
  /** 0..1 from left to right. */
  x: number;
  /** 0..1 from bottom to top. */
  y: number;
  display: string;
  /** Called while dragging and on arrow keys. */
  onChange: (x: number, y: number) => void;
  /** Called once when a drag or key press settles. */
  onCommit?: (x: number, y: number) => void;
  /** Axis names: [left, right] and [bottom, top]. */
  xAxis?: [string, string];
  yAxis?: [string, string];
  /** Labelled points on the field, e.g. presets; clicking one moves there. */
  marks?: readonly XYMark[];
  /** Live field and thumb trail (needs an EffectsProvider). Default true. */
  effects?: boolean;
  /** Leave out the label and readout row (the field keeps its name); for a wrapper with its own header. */
  bare?: boolean;
  /**
   * Performance use: called with true when a finger, the mouse or Space goes down on the field and false when it lifts
   * (never twice in a row with the same value), so a pad can engage an effect while touched and release it cleanly.
   */
  onHold?: (held: boolean) => void;
  /** Show the field as held without touching it (a MIDI note or a key is holding it). */
  held?: boolean;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A two-axis slider: a quiet field with a thumb, optional labelled marks. Arrow keys move by 2% (Shift: 10%). */
export function XYPad({ label, x, y, display, onChange, onCommit, xAxis, yAxis, marks = [], effects = true, bare = false, onHold, held = false }: XYPadProps) {
  const field = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const holding = useRef(false);
  const holdCb = useRef(onHold);
  holdCb.current = onHold;
  const hold = (v: boolean) => { if (holding.current === v) return; holding.current = v; holdCb.current?.(v); };
  // Never leave a hold stuck on when the pad goes away.
  useEffect(() => () => { if (holding.current) holdCb.current?.(false); }, []);
  useEffectLayer(field, 'field', { x, y, active }, effects);
  const last = useRef({ x, y });
  last.current = { x, y };

  const at = (event: PointerEvent<HTMLDivElement>) => {
    const box = field.current!.getBoundingClientRect();
    return { x: clamp01((event.clientX - box.left) / box.width), y: clamp01(1 - (event.clientY - box.top) / box.height) };
  };
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    // no text selection while dragging; focus by hand, since preventDefault also skips the click's focus
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    setActive(true);
    const p = at(event);
    onChange(p.x, p.y);
    hold(true);
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const p = at(event);
    onChange(p.x, p.y);
  };
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    setActive(false);
    hold(false);
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    const p = at(event);
    onCommit?.(p.x, p.y);
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (onHold && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); if (!event.repeat) hold(true); return; }
    const d = event.shiftKey ? 0.1 : 0.02;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    const m = moves[event.key];
    if (!m) return;
    event.preventDefault();
    const nx = clamp01(last.current.x + m[0]);
    const ny = clamp01(last.current.y + m[1]);
    onChange(nx, ny);
    onCommit?.(nx, ny);
  };

  return (
    <div className={bare ? 'xy-row bare' : 'xy-row'}>
      {bare ? null : (
        <span className="slider-head">
          <span className="slider-label">{label}</span>
          <span className="slider-value">{display}</span>
        </span>
      )}
      <div
        ref={field}
        className="xy-field"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuetext={display}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        onKeyUp={onHold ? (event) => { if (event.key === ' ' || event.key === 'Enter') hold(false); } : undefined}
        onBlur={onHold ? () => hold(false) : undefined}
        data-held={held || undefined}
        aria-keyshortcuts={onHold ? 'Space' : undefined}
      >
        {marks.map((m) => (
          <span key={m.id} className={m.tier ? `xy-mark ${m.tier}` : 'xy-mark'} data-label={m.showLabel === false ? 'off' : undefined}
            data-edge={m.x < 0.18 ? 'start' : m.x > 0.82 ? 'end' : undefined} data-loved={m.loved ? '' : undefined}
            style={{ left: `${m.x * 100}%`, bottom: `${m.y * 100}%`, ...(m.presence === undefined ? {} : { '--presence': Math.max(0, Math.min(1, m.presence)).toFixed(3) }), ...(m.heat === undefined ? {} : { '--heat': Math.max(0, Math.min(1, m.heat)).toFixed(3) }) } as CSSProperties}>
            <span className="xy-mark-label">{m.label}</span>
          </span>
        ))}
        <span className="xy-thumb" style={{ left: `${x * 100}%`, bottom: `${y * 100}%` }} aria-hidden="true" />
      </div>
      {xAxis || yAxis ? (
        <span className="xy-axes">
          {xAxis ? <span>{xAxis[0]} → {xAxis[1]}</span> : <span />}
          {yAxis ? <span>{yAxis[0]} ↑ {yAxis[1]}</span> : null}
        </span>
      ) : null}
    </div>
  );
}

export interface OrbitDot {
  id: string;
  label: string;
  /** -1..1 from left to right. */
  x: number;
  /** -1..1 from front (-1, drawn up) to back (+1). */
  z: number;
  /** -1..1 height, shown as dot size and opacity. Default 0. */
  y?: number;
  /** Any canvas colour or `var(--token)`. Default: the theme's clip palette (`--track-N`), then `--accent`. */
  color?: string;
}

export interface OrbitViewProps {
  /** Accessible name; the dots are listed after it, e.g. "Space: lead left front, pad right back". */
  label: string;
  /** Polled every animation frame while on screen (once per prop change when still). */
  dots: () => readonly OrbitDot[];
  /** Draw once per prop change, no animation loop. Reduce Motion does the same. */
  still?: boolean;
  /** Width and height in px. Default 120. */
  size?: number;
  /** Small text under the view, e.g. "Equal-power fallback: CPU high". */
  caption?: string;
}

export interface OrbitPoint {
  /** Pixel position from the top-left of the view. */
  x: number;
  y: number;
  /** Dot radius in px. */
  r: number;
  /** 0..1 opacity. */
  alpha: number;
}

const clampUnit = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : 0);

/** The room's radius inside a view of `size` px (a margin keeps the largest dot inside). */
export const orbitRoom = (size: number) => size / 2 - Math.max(6, size * 0.08);

/** Where a dot sits in a top-down view of `size` px: front is up, the listener in the centre. x and z are clamped to
 *  -1..1 and then to the room's circle; y (height) grows the dot and brightens it. */
export function orbitPoint(dot: Pick<OrbitDot, 'x' | 'z' | 'y'>, size: number): OrbitPoint {
  let x = clampUnit(dot.x);
  let z = clampUnit(dot.z);
  const m = Math.hypot(x, z);
  if (m > 1) {
    x /= m;
    z /= m;
  }
  const h = clampUnit(dot.y ?? 0);
  const c = size / 2;
  const room = orbitRoom(size);
  const base = Math.max(2.5, size * 0.035);
  return { x: c + x * room, y: c + z * room, r: base * (1 + 0.35 * h), alpha: 0.7 + 0.3 * h };
}

/** A dot in words for screen readers: "lead left front", "pad centre", "bass right back above". */
export function orbitWords(dot: OrbitDot): string {
  const x = clampUnit(dot.x), z = clampUnit(dot.z), h = clampUnit(dot.y ?? 0);
  const parts = [x < -0.25 ? 'left' : x > 0.25 ? 'right' : '', z < -0.25 ? 'front' : z > 0.25 ? 'back' : ''].filter(Boolean);
  if (!parts.length) parts.push('centre');
  if (h > 0.5) parts.push('above');
  else if (h < -0.5) parts.push('below');
  return `${dot.label} ${parts.join(' ')}`;
}

const orbitLabel = (label: string, dots: readonly OrbitDot[]) => `${label}: ${dots.length ? dots.map(orbitWords).join(', ') : 'no voices'}`;

/** Where each voice sits around the listener, seen from above: a room circle, a head with its nose to the front (up)
 *  and a dot per voice by x/z, sized and lit by height. `dots` is polled every frame while on screen; with Reduce
 *  Motion or `still` it is drawn once per prop change. Drawn on a canvas in the page's own colours; role="img" with
 *  the dots in words, updated at most once a second. */
export function OrbitView({ label, dots, still = false, size = 120, caption }: OrbitViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [aria, setAria] = useState(() => orbitLabel(label, dots()));

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    const css = getComputedStyle(c);
    const tok = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const colour = (v: string) => (v.startsWith('var(') ? tok(v.slice(4, -1).split(',')[0].trim(), tok('--accent', '#8fb3ff')) : v);
    const ink = tok('--ink-dim', 'rgba(246, 246, 243, 0.58)');
    const faint = tok('--ink-faint', 'rgba(246, 246, 243, 0.34)');
    const line = tok('--hairline', 'rgba(255, 255, 255, 0.14)');
    const soft = tok('--hairline-soft', 'rgba(255, 255, 255, 0.075)');
    const accent = tok('--accent', '#8fb3ff');
    const half = size / 2, room = orbitRoom(size), head = Math.max(4, size * 0.055);

    const draw = (list: readonly OrbitDot[]) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.globalAlpha = 1;
      g.lineWidth = 1;
      g.fillStyle = 'rgba(255, 255, 255, 0.02)';
      g.strokeStyle = line;
      g.beginPath();
      g.arc(half, half, room, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = soft;
      g.beginPath();
      g.arc(half, half, room / 2, 0, Math.PI * 2);
      g.moveTo(half, half - room);
      g.lineTo(half, half + room);
      g.moveTo(half - room, half);
      g.lineTo(half + room, half);
      g.stroke();
      // the listener: a head with its nose to the front (up)
      g.fillStyle = faint;
      g.beginPath();
      g.moveTo(half - head * 0.45, half - head * 0.8);
      g.lineTo(half, half - head * 1.7);
      g.lineTo(half + head * 0.45, half - head * 0.8);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 1.25;
      g.beginPath();
      g.arc(half, half, head, 0, Math.PI * 2);
      g.stroke();
      list.forEach((d, i) => {
        const p = orbitPoint(d, size);
        g.globalAlpha = p.alpha;
        g.fillStyle = d.color ? colour(d.color) : tok(`--track-${i % 12}`, accent);
        g.beginPath();
        g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        g.fill();
      });
      g.globalAlpha = 1;
    };

    const first = dots();
    draw(first);
    setAria(orbitLabel(label, first));
    if (still || reduced) return;

    let raf = 0, on = true, said = performance.now();
    const tick = (now: number) => {
      raf = 0;
      if (!on) return;
      const list = dots();
      draw(list);
      if (now - said >= 1000) {
        said = now;
        setAria(orbitLabel(label, list));
      }
      raf = requestAnimationFrame(tick);
    };
    const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => {
      on = e?.isIntersecting ?? true;
      if (on && !raf) raf = requestAnimationFrame(tick);
    });
    seen?.observe(c);
    raf = requestAnimationFrame(tick);
    return () => {
      on = false;
      seen?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [dots, still, reduced, size, label]);

  return (
    <figure className="orbit-view" style={{ '--orbit-size': `${size}px` } as CSSProperties}>
      <canvas ref={canvas} className="orbit-canvas" role="img" aria-label={aria} width={size} height={size} />
      {caption ? <figcaption className="orbit-caption">{caption}</figcaption> : null}
    </figure>
  );
}
