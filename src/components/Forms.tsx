// maia-ui form and status pieces built here (not in Merope), in the style of merope src/styles/prefs.css + player.css
// @ snapshot/flow-engine (df1621e): Tabs, Checkbox, RadioGroup, RangeSlider, Stepper, Progress, ProgressRing, Badge,
// EmptyState, Dropzone, Table. Keyboard first; every hit area grows to 44 px on touch screens (forms.css).

import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useEffectLayer } from './Effects';
import { CheckIcon, PlusIcon } from './Icons';
import { captureDrag } from '../lib/dragLock';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const snapTo = (v: number, step: number, min: number) => {
  const n = Math.round((v - min) / step) * step + min;
  return Number(n.toFixed(6));
};

/* Tabs -------------------------------------------------------------------- */

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  /** Small count or badge after the label. */
  meta?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps<T extends string> {
  /** Names the tab list for screen readers. */
  label: string;
  value: T;
  tabs: readonly TabItem<T>[];
  onChange: (value: T) => void;
  /** Ties the tabs to a TabPanel with the same id. */
  id?: string;
  orientation?: 'horizontal' | 'vertical';
  /** Stretch the tabs across the row. */
  wide?: boolean;
}

/** An ARIA tab list. Arrows move and select (Up/Down when vertical), Home and End jump, disabled tabs are skipped. */
export function Tabs<T extends string>({ label, value, tabs, onChange, id, orientation = 'horizontal', wide = false }: TabsProps<T>) {
  const auto = useId();
  const base = id ?? auto;
  const list = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const live = tabs.filter((t) => !t.disabled);
    if (!live.length) return;
    const i = live.findIndex((t) => t.value === value);
    const [back, fwd] = orientation === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    let next: TabItem<T> | undefined;
    if (e.key === fwd) next = live[(i + 1) % live.length];
    else if (e.key === back) next = live[(i - 1 + live.length) % live.length];
    else if (e.key === 'Home') next = live[0];
    else if (e.key === 'End') next = live[live.length - 1];
    if (!next) return;
    e.preventDefault();
    onChange(next.value);
    list.current?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
  };
  return (
    <div
      ref={list}
      className={wide ? 'tabs wide' : 'tabs'}
      role="tablist"
      aria-label={label}
      aria-orientation={orientation}
      data-orientation={orientation}
      onKeyDown={onKey}
    >
      {tabs.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            className="tab"
            id={`${base}-tab-${t.value}`}
            data-value={t.value}
            aria-selected={on}
            aria-controls={id ? `${base}-panel` : undefined}
            tabIndex={on ? 0 : -1}
            disabled={t.disabled}
            onClick={() => onChange(t.value)}
          >
            {t.label}
            {t.meta !== undefined ? <span className="tab-meta">{t.meta}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** The panel a Tabs list controls. Give both the same `id`; `value` is the selected tab. */
export function TabPanel({ id, value, children }: { id: string; value: string; children: ReactNode }) {
  return (
    <div className="tab-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`}>
      {children}
    </div>
  );
}

/* Checkbox and RadioGroup ------------------------------------------------- */

export interface CheckboxProps {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  description?: ReactNode;
  /** Shows a dash: some but not all of a group are on. */
  indeterminate?: boolean;
  disabled?: boolean;
  /** Hover text, e.g. a parameter's longer description. */
  title?: string;
}

/** A native checkbox (Space toggles, forms read it) drawn as a quiet hairline box. */
export function Checkbox({ label, checked, onChange, description, indeterminate = false, disabled, title }: CheckboxProps) {
  return (
    <label className="check-row" data-disabled={disabled || undefined} title={title}>
      <input
        type="checkbox"
        className="check-input"
        checked={checked}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : checked}
        ref={(el) => {
          if (el) el.indeterminate = indeterminate;
        }}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="check-box" aria-hidden="true">
        {indeterminate ? <span className="check-dash" /> : <CheckIcon size={11} />}
      </span>
      <span className="check-copy">
        <span className="check-label">{label}</span>
        {description ? <span className="check-description">{description}</span> : null}
      </span>
    </label>
  );
}

export interface RadioOption<T extends string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string> {
  label: string;
  value: T;
  options: readonly RadioOption<T>[];
  onChange: (value: T) => void;
  /** Hide the legend (still read by screen readers). */
  hideLabel?: boolean;
  inline?: boolean;
}

/** Native radios in a fieldset: arrow keys move the choice, Tab leaves the group. */
export function RadioGroup<T extends string>({ label, value, options, onChange, hideLabel = false, inline = false }: RadioGroupProps<T>) {
  const name = useId();
  return (
    <fieldset className={inline ? 'radio-group inline' : 'radio-group'}>
      <legend className={hideLabel ? 'visually-hidden' : 'radio-legend'}>{label}</legend>
      {options.map((o) => (
        <label key={o.value} className="radio-row" data-disabled={o.disabled || undefined}>
          <input
            type="radio"
            className="radio-input"
            name={name}
            value={o.value}
            checked={o.value === value}
            disabled={o.disabled}
            onChange={() => onChange(o.value)}
          />
          <span className="radio-dot" aria-hidden="true" />
          <span className="check-copy">
            <span className="check-label">{o.label}</span>
            {o.description ? <span className="check-description">{o.description}</span> : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/* RangeSlider ------------------------------------------------------------- */

export interface RangeSliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: readonly [number, number];
  onChange: (value: [number, number]) => void;
  /** Called once when a drag ends or a key press lands. */
  onCommit?: (value: [number, number]) => void;
  /** Formats each end for display and screen readers. */
  format?: (n: number) => string;
  /** Double-click resets to this range. */
  defaultValue?: readonly [number, number];
}

/** Two thumbs on one track, for a span such as a BPM range. Thumbs never cross. Arrows move by a step (Shift: a tenth
 *  of the range), PageUp/PageDown by a tenth, Home/End to the ends. Shift while dragging moves ten times finer. */
export function RangeSlider({ label, min, max, step = 1, value, onChange, onCommit, format = String, defaultValue }: RangeSliderProps) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ thumb: 0 | 1; x: number; v: number } | null>(null);
  const live = useRef<[number, number]>([value[0], value[1]]);
  live.current = [value[0], value[1]];
  const span = max - min || 1;
  const pct = (v: number) => ((v - min) / span) * 100;

  const set = (thumb: 0 | 1, v: number) => {
    const [lo, hi] = live.current;
    const n = snapTo(clamp(v, min, max), step, min);
    const next: [number, number] = thumb === 0 ? [Math.min(n, hi), hi] : [lo, Math.max(n, lo)];
    if (next[0] !== lo || next[1] !== hi) onChange(next);
    live.current = next;
    return next;
  };
  const valueAt = (clientX: number) => {
    const box = track.current!.getBoundingClientRect();
    return min + clamp((clientX - box.left) / box.width, 0, 1) * span;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-thumb]');
    const at = valueAt(e.clientX);
    const [lo, hi] = live.current;
    const dLo = Math.abs(at - lo), dHi = Math.abs(at - hi);
    const thumb: 0 | 1 = target ? (Number(target.dataset.thumb) as 0 | 1) : dLo < dHi ? 0 : dLo > dHi ? 1 : at < lo ? 0 : 1;
    captureDrag(e);
    track.current?.querySelector<HTMLElement>(`[data-thumb="${thumb}"]`)?.focus();
    if (!target) set(thumb, at);
    drag.current = { thumb, x: e.clientX, v: live.current[thumb] };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const width = track.current!.getBoundingClientRect().width || 1;
    // Incremental, unsnapped: Shift can come and go mid-drag without the thumb jumping.
    d.v = clamp(d.v + ((e.clientX - d.x) / width) * span * (e.shiftKey ? 0.1 : 1), min, max);
    d.x = e.clientX;
    set(d.thumb, d.v);
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    onCommit?.(live.current);
  };
  const onKey = (thumb: 0 | 1) => (e: KeyboardEvent<HTMLDivElement>) => {
    const big = Math.max(step, span / 10);
    const cur = live.current[thumb];
    const moves: Record<string, number> = {
      ArrowRight: e.shiftKey ? big : step,
      ArrowUp: e.shiftKey ? big : step,
      ArrowLeft: -(e.shiftKey ? big : step),
      ArrowDown: -(e.shiftKey ? big : step),
      PageUp: big,
      PageDown: -big,
    };
    let next: number | undefined;
    if (e.key in moves) next = cur + moves[e.key];
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === undefined) return;
    e.preventDefault();
    onCommit?.(set(thumb, next));
  };
  const reset = () => {
    if (!defaultValue) return;
    const next: [number, number] = [defaultValue[0], defaultValue[1]];
    onChange(next);
    onCommit?.(next);
  };
  const [lo, hi] = value;
  return (
    <div className="slider-row range-slider" role="group" aria-label={label}>
      <span className="slider-head">
        <span className="slider-label">{label}</span>
        <span className="slider-value">
          {format(lo)} – {format(hi)}
        </span>
      </span>
      <div
        ref={track}
        className="range-track"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={reset}
      >
        <span className="range-fill" style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }} />
        {([0, 1] as const).map((t) => (
          <div
            key={t}
            className="range-thumb"
            data-thumb={t}
            role="slider"
            tabIndex={0}
            aria-label={`${label}, ${t === 0 ? 'low' : 'high'}`}
            aria-valuemin={t === 0 ? min : lo}
            aria-valuemax={t === 0 ? hi : max}
            aria-valuenow={t === 0 ? lo : hi}
            aria-valuetext={format(t === 0 ? lo : hi)}
            style={{ left: `${pct(t === 0 ? lo : hi)}%` }}
            onKeyDown={onKey(t)}
          />
        ))}
      </div>
    </div>
  );
}

/* Stepper ----------------------------------------------------------------- */

export interface StepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shown after the number, e.g. "s" or "bpm". */
  unit?: string;
  /** Hide the label (still read by screen readers). */
  hideLabel?: boolean;
  disabled?: boolean;
}

/** A number with − and + buttons. Typing works too; arrows step (Shift: ×10), PageUp/PageDown ×10, Home/End to the
 *  bounds. A half-typed value never reaches onChange; it settles on blur. */
export function Stepper({ label, value, onChange, min = -Infinity, max = Infinity, step = 1, unit, hideLabel = false, disabled }: StepperProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const put = (v: number) => {
    const n = clamp(snapTo(v, step, Number.isFinite(min) ? min : 0), min, max);
    if (n !== value) onChange(n);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const big = step * 10;
    const moves: Record<string, number> = { ArrowUp: e.shiftKey ? big : step, ArrowDown: -(e.shiftKey ? big : step), PageUp: big, PageDown: -big };
    if (e.key in moves) {
      e.preventDefault();
      setDraft(null);
      put(value + moves[e.key]);
    } else if (e.key === 'Home' && Number.isFinite(min)) {
      e.preventDefault();
      put(min);
    } else if (e.key === 'End' && Number.isFinite(max)) {
      e.preventDefault();
      put(max);
    } else if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  };
  const settle = () => {
    if (draft === null) return;
    const n = Number(draft);
    setDraft(null);
    if (draft.trim() !== '' && Number.isFinite(n)) put(n);
  };
  return (
    <div className="stepper-row">
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : 'stepper-label'}>
        {label}
      </label>
      <span className="stepper" data-disabled={disabled || undefined}>
        <button type="button" className="stepper-button" tabIndex={-1} aria-label={`Less ${label}`} disabled={disabled || value <= min} onClick={() => put(value - step)}>
          <span aria-hidden="true">−</span>
        </button>
        <input
          id={id}
          className="stepper-input"
          type="text"
          inputMode="decimal"
          role="spinbutton"
          aria-valuenow={value}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-valuetext={unit ? `${value} ${unit}` : undefined}
          value={draft ?? String(value)}
          disabled={disabled}
          size={Math.max(2, String(draft ?? value).length)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={settle}
          onKeyDown={onKey}
        />
        {unit ? <span className="stepper-unit" aria-hidden="true">{unit}</span> : null}
        <button type="button" className="stepper-button" tabIndex={-1} aria-label={`More ${label}`} disabled={disabled || value >= max} onClick={() => put(value + step)}>
          <PlusIcon size={11} />
        </button>
      </span>
    </div>
  );
}

/* Progress, ProgressRing -------------------------------------------------- */

export interface ProgressProps {
  label: string;
  /** 0..1, or undefined while the length is unknown (a quiet sweep). */
  value?: number;
  /** Text on the right, e.g. "3 of 8". Defaults to a percentage. */
  display?: string;
  /** Hide the label row (the bar is still named). */
  bare?: boolean;
  /** A soft glow at the leading edge with a few motes drifting off it. On by default. */
  glow?: boolean;
  /** Colours the fill and its glow. */
  tone?: Tone;
  /** Engine glow and particles on the head (needs an EffectsProvider); the CSS motes stay either way. Default true. */
  effects?: boolean;
}

const TONE_VAR: Record<Tone, string> = { neutral: 'var(--ink-solid)', ours: 'var(--live)', live: 'var(--live)', info: 'var(--info)', warn: 'var(--warn)', error: 'var(--error)' };

const Motes = () => (
  <>
    <i className="progress-mote" />
    <i className="progress-mote" />
    <i className="progress-mote" />
    <i className="progress-mote" />
  </>
);

/** A thin hairline progress bar. Its head glows softly and sheds a few motes (CSS only; Reduce Motion keeps the glow,
 *  drops the motes). */
export function Progress({ label, value, display, bare = false, glow = true, tone = 'neutral', effects = true }: ProgressProps) {
  const v = value === undefined ? undefined : clamp(value, 0, 1);
  const track = useRef<HTMLDivElement>(null);
  const engine = useEffectLayer(track, 'progress', { value: v, busy: v === undefined }, effects && glow, TONE_VAR[tone]);
  const text = display ?? (v === undefined ? '' : `${Math.round(v * 100)}%`);
  return (
    <div className="progress" data-tone={tone}>
      {bare ? null : (
        <span className="slider-head">
          <span className="slider-label">{label}</span>
          <span className="slider-value">{text}</span>
        </span>
      )}
      <div
        ref={track}
        className="progress-track"
        data-engine={engine || undefined}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v === undefined ? undefined : Math.round(v * 100)}
        aria-valuetext={text || undefined}
        data-indeterminate={v === undefined || undefined}
      >
        <span className="progress-clip">
          <span className="progress-fill" style={v === undefined ? undefined : { transform: `scaleX(${v})` }} />
        </span>
        {glow && (v === undefined || v > 0) ? (
          <span className="progress-lane" aria-hidden="true">
            <span className="progress-head" style={v === undefined ? undefined : { left: `${v * 100}%` }}>
              <Motes />
            </span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** A small ring, for a run or a download in a tight spot. With glow, a soft mote rides the arc's head (orbiting while
 *  indeterminate). */
export function ProgressRing({ label, value, size = 22, display, glow = true, tone = 'neutral', effects = true }: { label: string; value?: number; size?: number; display?: string; glow?: boolean; tone?: Tone; effects?: boolean }) {
  const v = value === undefined ? undefined : clamp(value, 0, 1);
  const ring = useRef<HTMLSpanElement>(null);
  useEffectLayer(ring, 'spinner', { value: v, busy: v === undefined }, effects && glow, TONE_VAR[tone]);
  const r = 9;
  const c = 2 * Math.PI * r;
  const t = v ?? 0.3;
  const head = { x: 11 + r * Math.cos(t * 2 * Math.PI), y: 11 + r * Math.sin(t * 2 * Math.PI) };
  return (
    <span
      ref={ring}
      className="progress-ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v === undefined ? undefined : Math.round(v * 100)}
      aria-valuetext={display}
      data-indeterminate={v === undefined || undefined}
      data-tone={tone}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 22 22" aria-hidden="true">
        <circle cx="11" cy="11" r={r} className="progress-ring-track" />
        <circle
          cx="11"
          cy="11"
          r={r}
          className="progress-ring-fill"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - t)}
        />
        {glow && t > 0 ? <circle cx={head.x} cy={head.y} r={1.3} className="progress-ring-mote" /> : null}
      </svg>
    </span>
  );
}

/* Badge, EmptyState ------------------------------------------------------- */

/** ours: the user's own (or the live/good state); the rest name a status. */
export type Tone = 'neutral' | 'ours' | 'live' | 'info' | 'warn' | 'error';

/** A small pill of status text. `dot` adds a coloured dot before it. */
export function Badge({ children, tone = 'neutral', dot = false, title, variant = 'tint', color }: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  title?: string;
  /** tint (default): a faint fill under the edge; outline: the edge only. */
  variant?: 'tint' | 'outline';
  /** Any CSS colour (or var()) in place of the tone's hue, for an app's own brand colour. */
  color?: string;
}) {
  return (
    <span className="badge" data-tone={tone} data-variant={variant === 'outline' ? 'outline' : undefined} title={title}
      style={color ? ({ '--badge': color } as CSSProperties) : undefined}>
      {dot ? <span className="badge-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** A logo or brand mark drawn in the current text colour (the image is used as a mask), sized to the text's cap height.
 *  Pass any SVG or PNG URL; maia-ui carries no marks of its own. */
export function BrandMark({ src, label, size = '0.72em', aspect = 1, title }: { src: string; label: string; size?: string; /** width / height, for a wordmark wider than it is tall. */ aspect?: number; title?: string }) {
  return (
    <span
      className="brand-mark-img"
      role="img"
      aria-label={label}
      title={title}
      style={{ '--mark': `url("${src}")`, height: size, width: aspect === 1 ? size : `calc(${size} * ${aspect})` } as CSSProperties}
    />
  );
}

export interface EmptyStateProps {
  /** The one line that says why it's empty. */
  children: ReactNode;
  title?: string;
  icon?: ReactNode;
  /** A button or link to fix it. */
  action?: ReactNode;
  /** Just the faint line, no frame (for lists and loading). */
  compact?: boolean;
}

export function EmptyState({ children, title, icon, action, compact = false }: EmptyStateProps) {
  if (compact) return <p className="empty-state compact">{children}</p>;
  return (
    <div className="empty-state">
      {icon ? <span className="empty-state-icon" aria-hidden="true">{icon}</span> : null}
      {title ? <h3 className="empty-state-title">{title}</h3> : null}
      <p className="empty-state-text">{children}</p>
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  );
}

/* Dropzone ---------------------------------------------------------------- */

export interface DropzoneProps {
  label: string;
  onFiles: (files: File[]) => void;
  /** Same as an input's accept, e.g. "audio/*". */
  accept?: string;
  multiple?: boolean;
  hint?: ReactNode;
  disabled?: boolean;
}

const accepts = (file: File, accept?: string) => {
  if (!accept) return true;
  return accept.split(',').some((raw) => {
    const a = raw.trim().toLowerCase();
    if (!a) return false;
    if (a.startsWith('.')) return file.name.toLowerCase().endsWith(a);
    if (a.endsWith('/*')) return file.type.toLowerCase().startsWith(a.slice(0, -1));
    return file.type.toLowerCase() === a;
  });
};

/** Drop files here, or click (or Space/Enter) to pick them. Files that don't match `accept` are left out. */
export function Dropzone({ label, onFiles, accept, multiple = false, hint, disabled }: DropzoneProps) {
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => accepts(f, accept));
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) take(e.dataTransfer.files);
  };
  return (
    <label
      className="dropzone"
      data-over={over || undefined}
      data-disabled={disabled || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <input
        type="file"
        className="dropzone-input"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = '';
        }}
      />
      <span className="dropzone-icon" aria-hidden="true">
        <PlusIcon size={14} />
      </span>
      <span className="dropzone-label">{label}</span>
      {hint ? <span className="dropzone-hint">{hint}</span> : null}
    </label>
  );
}

/** Exported for tests: does a file match an accept list? */
export const fileMatches = accepts;

/* Table ------------------------------------------------------------------- */

export interface TableColumn<R> {
  key: string;
  label: ReactNode;
  /** The cell; defaults to row[key]. */
  render?: (row: R, index: number) => ReactNode;
  align?: 'start' | 'end' | 'center';
  /** CSS width, e.g. 120 or '30%'. */
  width?: number | string;
  /** Mono, tabular numbers. */
  numeric?: boolean;
  /** Let the column shrink with an ellipsis. */
  truncate?: boolean;
}

export interface TableProps<R> {
  /** Names the table for screen readers (a caption, visually hidden unless showCaption). */
  label: string;
  columns: readonly TableColumn<R>[];
  rows: readonly R[];
  rowKey: (row: R, index: number) => string;
  /** Shown in place of the body when there are no rows. */
  empty?: ReactNode;
  /** Marks a row selected (aria-selected, highlighted). */
  selected?: (row: R) => boolean;
  onRowClick?: (row: R) => void;
  showCaption?: boolean;
  /** Keep the header in view while the table scrolls inside a fixed-height parent. */
  stickyHeader?: boolean;
}

/** A quiet hairline table: real <table> markup, a caption for its name, optional sticky header and row selection. */
export function Table<R>({ label, columns, rows, rowKey, empty, selected, onRowClick, showCaption = false, stickyHeader = true }: TableProps<R>) {
  return (
    <div className="table-wrap">
      <table className="maia-table" data-sticky={stickyHeader || undefined}>
        <caption className={showCaption ? 'table-caption' : 'visually-hidden'}>{label}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-align={c.align} style={c.width !== undefined ? { width: c.width } : undefined}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty ? (
            <tr>
              <td colSpan={columns.length} className="table-empty">{empty}</td>
            </tr>
          ) : null}
          {rows.map((r, i) => (
            <tr
              key={rowKey(r, i)}
              aria-selected={selected ? selected(r) : undefined}
              data-clickable={onRowClick ? true : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => {
                // Enter or Space on the row itself (not on a control inside a cell) does what a click does.
                if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                e.preventDefault();
                onRowClick(r);
              } : undefined}
            >
              {columns.map((c) => (
                <td key={c.key} data-align={c.align} data-numeric={c.numeric || undefined} data-truncate={c.truncate || undefined}>
                  {c.render ? c.render(r, i) : String((r as Record<string, unknown>)[c.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
