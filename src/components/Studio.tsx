// maia-ui studio components built here (not in Merope), style source merope src/styles/prefs.css @ snapshot/flow-engine
// (df1621e): settings shell (category rail + pane), knob, fader, control grid (sliders or dials), Param, column list,
// block queue, now bar.

import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { keyStep, Segmented, Slider } from './Controls';
import { useEffectLayer } from './Effects';
import { CloseIcon } from './Icons';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface Category { id: string; label: string; group?: string; hint?: string }

export interface SettingsShellProps {
  title: string;
  categories: readonly Category[];
  active: string;
  onActive: (id: string) => void;
  onClose: () => void;
  children: ReactNode;
}

/** A settings view over a dimmed backdrop: a rail of categories grouped by type, and the active category's pane. Arrows move the rail, Esc closes. */
export function SettingsShell({ title, categories, active, onActive, onClose, children }: SettingsShellProps) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => { rail.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus(); }, []);
  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = categories.findIndex((c) => c.id === active);
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = categories[(i + d + categories.length) % categories.length];
    onActive(next.id);
    rail.current?.querySelector<HTMLButtonElement>(`[data-id="${next.id}"]`)?.focus();
  };
  let lastGroup: string | undefined;
  const current = categories.find((c) => c.id === active);
  return (
    <div className="settings-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="settings-shell" role="dialog" aria-label={title}>
        <div className="settings-rail" role="tablist" aria-orientation="vertical" aria-label={title} ref={rail} onKeyDown={onRailKey}>
          <div className="settings-title">{title}</div>
          {categories.map((c) => {
            const head = c.group && c.group !== lastGroup ? <div className="settings-group" key={`g-${c.group}`}>{c.group}</div> : null;
            lastGroup = c.group;
            return [
              head,
              <button key={c.id} data-id={c.id} type="button" role="tab" className="settings-tab" aria-selected={c.id === active}
                tabIndex={c.id === active ? 0 : -1} onClick={() => onActive(c.id)}>
                {c.label}
              </button>,
            ];
          })}
        </div>
        <div className="settings-pane" role="tabpanel">
          <header className="settings-pane-head">
            <div>
              <h2>{current?.label}</h2>
              {current?.hint ? <p>{current.hint}</p> : null}
            </div>
            <button type="button" className="icon-button" aria-label="Close settings" onClick={onClose}><CloseIcon size={14} /></button>
          </header>
          <div className="settings-pane-body">{children}</div>
        </div>
      </section>
    </div>
  );
}

/** A small titled group inside a pane. `span` lets it take 2 or 3 grid columns. */
export function PaneGroup({ title, span = 1, children }: { title?: string; span?: 1 | 2 | 3; children: ReactNode }) {
  return (
    <div className="pane-group" style={{ gridColumn: `span ${span}` }}>
      {title ? <div className="pane-group-title">{title}</div> : null}
      {children}
    </div>
  );
}

export type ParamDisplay = 'slider' | 'dial';

const DisplayDefault = createContext<ParamDisplay>('slider');
const GridDisplay = createContext<ParamDisplay | null>(null);

/** App-wide default for how Params draw (a grid's remembered choice still wins). */
export function ParamDisplayProvider({ value, children }: { value: ParamDisplay; children: ReactNode }) {
  return <DisplayDefault.Provider value={value}>{children}</DisplayDefault.Provider>;
}

const storeKey = (k: string) => `maia-ui.param-display.${k}`;
const readStored = (k?: string): ParamDisplay | null => {
  if (!k || typeof localStorage === 'undefined') return null;
  try {
    const v = localStorage.getItem(storeKey(k));
    return v === 'slider' || v === 'dial' ? v : null;
  } catch {
    return null;
  }
};

export interface ControlGridProps {
  /** Columns in slider mode, or 'auto' for as many as fit at minColumn wide. Dial mode always packs as many as fit. */
  columns?: 2 | 3 | 4 | 'auto';
  /** Narrowest slider column with columns='auto', in px. */
  minColumn?: number;
  /** Heading shown beside the Sliders / Dials toggle. */
  title?: string;
  /** Controlled display; leave out to let the grid keep its own (remembered under storageKey). */
  display?: ParamDisplay;
  onDisplay?: (display: ParamDisplay) => void;
  /** Remembers this grid's choice in localStorage. */
  storageKey?: string;
  /** Show the Sliders / Dials toggle. Defaults to true when there is a title, a storageKey or onDisplay. */
  toggle?: boolean;
  children: ReactNode;
}

/** A grid of compact controls and groups. Params inside draw as sliders or dials; the header toggle switches them all. */
export function ControlGrid({ columns = 3, minColumn = 200, title, display, onDisplay, storageKey, toggle, children }: ControlGridProps) {
  const fallback = useContext(DisplayDefault);
  const [own, setOwn] = useState<ParamDisplay | null>(() => readStored(storageKey));
  const mode = display ?? own ?? fallback;
  const set = (d: ParamDisplay) => {
    setOwn(d);
    if (storageKey) {
      try { localStorage.setItem(storeKey(storageKey), d); } catch { /* storage off */ }
    }
    onDisplay?.(d);
  };
  const showToggle = toggle ?? Boolean(title || storageKey || onDisplay);
  return (
    <GridDisplay.Provider value={mode}>
      {showToggle || title ? (
        <div className="control-grid-head">
          {title ? <span className="pane-group-title">{title}</span> : <span />}
          {showToggle ? (
            <Segmented label={title ? `${title}: control style` : 'Control style'} value={mode} onChange={set}
              options={[{ value: 'slider', label: 'Sliders' }, { value: 'dial', label: 'Dials' }]} />
          ) : null}
        </div>
      ) : null}
      <div className="control-grid" data-display={mode}
        style={mode === 'dial' ? undefined : { gridTemplateColumns: columns === 'auto' ? `repeat(auto-fill, minmax(min(${minColumn}px, 100%), 1fr))` : `repeat(${columns}, minmax(0, 1fr))` }}>
        {children}
      </div>
    </GridDisplay.Provider>
  );
}

export interface ParamProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Double-click resets to this. */
  defaultValue?: number;
  /** Appended to the number, e.g. "Hz" or "%". */
  unit?: string;
  /** Full control over the shown value (wins over unit). */
  format?: (v: number) => string;
  onChange: (v: number) => void;
  /** Force a look; otherwise the surrounding ControlGrid (or the app default) decides. */
  variant?: ParamDisplay;
  /** Dial only: which drags turn it (default both). */
  axis?: DragAxis;
  /** Effect layer (needs an EffectsProvider). Default true. */
  effects?: boolean;
  disabled?: boolean;
}

/** One parameter, drawn as a Slider or a Knob with identical props, keys and screen-reader output. */
export function Param({ variant, format, unit, axis, effects, ...rest }: ParamProps) {
  const grid = useContext(GridDisplay);
  const fallback = useContext(DisplayDefault);
  const mode = variant ?? grid ?? fallback;
  const display = format ? format(rest.value) : `${trimNum(rest.value, rest.step)}${unit ? ` ${unit}` : ''}`;
  return mode === 'dial' ? <Knob {...rest} axis={axis} effects={effects} display={display} /> : <Slider {...rest} effects={effects} display={display} />;
}

const trimNum = (v: number, step = 0.01) => {
  const places = Math.min(4, Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)));
  return Number(v.toFixed(places)).toString();
};

export type DragAxis = 'both' | 'vertical' | 'horizontal';

interface DragValue {
  label: string; value: number; min: number; max: number; step?: number; display: string; onChange: (v: number) => void;
  defaultValue?: number; disabled?: boolean;
  /** Which drags move it: both (up or right raise, down or left lower; diagonals add), or one axis. Default both. */
  axis?: DragAxis;
  /** Knob: an effect layer while it turns (needs an EffectsProvider). Default true. */
  effects?: boolean;
}

/** Drag moves a value (Shift: ten times finer), the wheel and trackpad too (both axes), double-click resets to
 *  defaultValue. Keys match Slider: arrows step, Shift+arrows and PageUp/PageDown move a tenth, Home/End go to the
 *  ends. Shared by Knob and Fader. `pixels` is the drag for the full range. */
function useDrag(props: DragValue, pixels: number) {
  const { value, min, max, step = 0.01, onChange, defaultValue, disabled, axis = 'both' } = props;
  const start = useRef<{ x: number; y: number; v: number } | null>(null);
  const el = useRef<HTMLElement | null>(null);
  const live = useRef(props);
  live.current = props;
  const snap = (v: number) => clamp(Number((Math.round((v - min) / step) * step + min).toFixed(6)), min, max);
  const along = (dx: number, dy: number, ax: DragAxis) => (ax === 'vertical' ? -dy : ax === 'horizontal' ? dx : dx - dy);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let acc: number | null = null;
    let last = 0;
    // Native and non-passive, so the page doesn't scroll while the wheel turns the knob.
    const onWheel = (e: WheelEvent) => {
      const p = live.current;
      if (p.disabled) return;
      e.preventDefault();
      const now = performance.now();
      if (acc === null || now - last > 400) acc = p.value;
      last = now;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      // Scrolling up or right raises, down or left lowers. Shift may swap the wheel's axes, so both count.
      const d = along(e.deltaX * unit, e.deltaY * unit, p.axis ?? 'both');
      const lo = p.min, hi = p.max, st = p.step ?? 0.01;
      acc = clamp(acc + (d / pixels) * (hi - lo) * (e.shiftKey ? 0.1 : 1), lo, hi);
      const n = clamp(Number((Math.round((acc - lo) / st) * st + lo).toFixed(6)), lo, hi);
      if (n !== p.value) p.onChange(n);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [pixels]);
  return {
    ref: (node: HTMLElement | null) => { el.current = node; },
    'data-axis': axis,
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (disabled || e.button !== 0) return;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not an active pointer */ }
      e.currentTarget.dataset.dragging = 'true';
      start.current = { x: e.clientX, y: e.clientY, v: value };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s) return;
      const d = along(e.clientX - s.x, e.clientY - s.y, axis);
      s.v = clamp(s.v + (d / pixels) * (max - min) * (e.shiftKey ? 0.1 : 1), min, max);
      s.x = e.clientX;
      s.y = e.clientY;
      const n = snap(s.v);
      if (n !== value) onChange(n);
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => { start.current = null; delete e.currentTarget.dataset.dragging; },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => { start.current = null; delete e.currentTarget.dataset.dragging; },
    onDoubleClick: () => { if (defaultValue !== undefined && !disabled) onChange(defaultValue); },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      const next = keyStep(e.key, e.shiftKey, value, min, max, step);
      if (next === null) return;
      e.preventDefault();
      onChange(snap(next));
    },
  };
}

/** A small rotary knob, value inline below. Drag up or right to raise, down or left to lower (or set `axis`); the
 *  wheel turns it too. */
export function Knob(props: DragValue) {
  const { label, value, min, max, display, effects = true } = props;
  const t = (value - min) / (max - min || 1);
  const a0 = -135;
  const a = a0 + 270 * t;
  const dial = useRef<HTMLDivElement | null>(null);
  const [turning, setTurning] = useState(false);
  useEffectLayer(dial, 'spinner', { value: (((a / 360) % 1) + 1) % 1, active: turning }, effects);
  const drag = useDrag(props, 200);
  const arc = (from: number, to: number) => {
    const r = 15;
    const p = (deg: number) => [20 + r * Math.sin((deg * Math.PI) / 180), 20 - r * Math.cos((deg * Math.PI) / 180)];
    const [x0, y0] = p(from);
    const [x1, y1] = p(to);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  return (
    <div className="knob" data-disabled={props.disabled || undefined}>
      <div className="knob-dial" role="slider" tabIndex={props.disabled ? -1 : 0} aria-label={label} aria-disabled={props.disabled || undefined} aria-valuemin={min} aria-valuemax={max}
        aria-valuenow={value} aria-valuetext={display} {...drag}
        ref={(node) => { drag.ref(node); dial.current = node; }}
        onPointerDown={(e) => { setTurning(true); drag.onPointerDown(e); }}
        onPointerUp={(e) => { setTurning(false); drag.onPointerUp(e); }}
        onPointerCancel={(e) => { setTurning(false); drag.onPointerCancel(e); }}>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d={arc(a0, 135)} className="knob-track" />
          {t > 0.002 ? <path d={arc(a0, a)} className="knob-fill" /> : null}
          <line x1="20" y1="20" x2={20 + 9 * Math.sin((a * Math.PI) / 180)} y2={20 - 9 * Math.cos((a * Math.PI) / 180)} className="knob-pointer" />
        </svg>
      </div>
      <span className="knob-label">{label}</span>
      <span className="knob-value">{display}</span>
    </div>
  );
}

/** A vertical console fader. Drag the cap, or click the track. */
export function Fader(props: DragValue) {
  const { label, value, min, max, step = 0.01, display, onChange, disabled } = props;
  const t = (value - min) / (max - min || 1);
  const drag = useDrag({ ...props, axis: 'vertical' }, 120);
  return (
    <div className="fader" data-disabled={disabled || undefined}>
      <span className="fader-value">{display}</span>
      <div className="fader-track" role="slider" tabIndex={disabled ? -1 : 0} aria-orientation="vertical" aria-label={label}
        aria-disabled={disabled || undefined} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={display}
        {...drag}
        onPointerDown={(e) => {
          if (disabled) return;
          const box = e.currentTarget.getBoundingClientRect();
          if (e.target === e.currentTarget && box.height > 0) {
            const raw = min + clamp(1 - (e.clientY - box.top) / box.height, 0, 1) * (max - min);
            const n = clamp(Number((Math.round((raw - min) / step) * step + min).toFixed(6)), min, max);
            if (n !== value) onChange(n);
          }
          drag.onPointerDown(e);
        }}>
        <span className="fader-fill" style={{ height: `${t * 100}%` }} />
        <span className="fader-cap" style={{ bottom: `${t * 100}%` }} />
      </div>
      <span className="fader-label">{label}</span>
    </div>
  );
}

export interface ColumnItem { id: string; label: string; meta?: string }

/** One Finder-like column: a list with a chevron on the selected row; the next column or detail sits to its right. */
export function ColumnList({ label, items, value, onChange }: { label: string; items: readonly ColumnItem[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="column-list" role="listbox" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" role="option" aria-selected={it.id === value} className="column-item" onClick={() => onChange(it.id)}>
          <span>{it.label}</span>
          {it.meta ? <span className="column-meta">{it.meta}</span> : null}
          <span className="column-chevron" aria-hidden="true">›</span>
        </button>
      ))}
    </div>
  );
}

export interface QueueBlock { id: string; label: string; minutes: number; active?: boolean; progress?: number; tint?: string }

/** A calm row of timed blocks, widths by duration; the active one fills as it plays. */
export function BlockQueue({ blocks, onMove, onRemove, onSelect }: {
  blocks: readonly QueueBlock[];
  onMove?: (index: number, to: number) => void;
  onRemove?: (index: number) => void;
  onSelect?: (index: number) => void;
}) {
  return (
    <ol className="block-queue">
      {blocks.map((b, i) => (
        <li key={b.id} className="queue-block" data-active={b.active || undefined} style={{ flexGrow: Math.max(1, b.minutes) }}>
          <span className="queue-fill" style={{ width: `${(b.active ? b.progress ?? 0 : 0) * 100}%`, background: b.tint }} />
          <button type="button" className="queue-main" onClick={() => onSelect?.(i)} title={`${b.label} · ${b.minutes} min`}>
            <span className="queue-label">{b.label}</span>
            <span className="queue-meta">{b.minutes}m</span>
          </button>
          {onMove || onRemove ? (
            <span className="queue-tools">
              {onMove ? <button type="button" aria-label={`Move ${b.label} earlier`} disabled={i === 0} onClick={() => onMove(i, i - 1)}>‹</button> : null}
              {onMove ? <button type="button" aria-label={`Move ${b.label} later`} disabled={i === blocks.length - 1} onClick={() => onMove(i, i + 1)}>›</button> : null}
              {onRemove ? <button type="button" aria-label={`Remove ${b.label}`} onClick={() => onRemove(i)}>×</button> : null}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** The always-visible compact bar: a glass strip holding a few controls and quiet text. */
export function NowBar({ children, progress }: { children: ReactNode; progress?: number }) {
  return (
    <div className="now-bar" role="region" aria-label="Now playing">
      {children}
      {progress !== undefined ? <span className="now-bar-progress" style={{ width: `${clamp(progress, 0, 1) * 100}%` }} /> : null}
    </div>
  );
}

/** A multi-line mono text field (JSON, notes), styled like TextField. */
export function TextArea({ label, value, onChange, rows = 6, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <label className="text-field text-area">
      <span>{label}</span>
      <textarea rows={rows} value={value} placeholder={placeholder} spellCheck={false} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
