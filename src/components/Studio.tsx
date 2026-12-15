// maia-ui studio components built here (not in Merope), style source merope src/styles/prefs.css @ snapshot/flow-engine
// (df1621e): settings shell (category rail + pane), knob, fader, control grid (sliders or dials), Param, column list,
// block queue, now bar.

import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { keyStep, Segmented, Slider } from './Controls';
import { useEffectLayer } from './Effects';
import { steady, useLiveMark } from './HardwareSlider';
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
  /** `large` takes most of the window, for a panel that is the app's main place for settings. Default `regular`. */
  size?: 'regular' | 'large';
  /** `sprout` grows out of the middle of the window. Default `rise`. Reduce motion turns both off. */
  entrance?: 'rise' | 'sprout';
  /** The window goes faint while a slider or dial in it is dragged, so what it changes can be seen behind it. */
  seeThrough?: boolean;
  closeLabel?: string;
  /** For the window itself, e.g. for a button's aria-controls. */
  id?: string;
  /** Shown in the pane's header, before the close button. */
  actions?: ReactNode;
  className?: string;
}

const REACHABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A settings view over a dimmed backdrop: a rail of categories grouped by type, and the active category's pane. Arrows
 *  move the rail, Esc closes. Tab stays inside, and focus goes back to where it was. On a phone the rail is a block of
 *  buttons above the pane, so every category shows. */
export function SettingsShell({ title, categories, active, onActive, onClose, children, size = 'regular', entrance = 'rise', seeThrough = false, closeLabel = 'Close settings', id, actions, className }: SettingsShellProps) {
  const rail = useRef<HTMLDivElement>(null), shell = useRef<HTMLElement>(null), body = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); close.current(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    rail.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    return () => { if (before && document.contains(before)) before.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [active]);
  const onTab = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab') return;
    const items = [...shell.current!.querySelectorAll<HTMLElement>(REACHABLE)].filter((x) => x.tabIndex >= 0 && x.offsetParent !== null);
    const first = items[0], last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = categories.findIndex((c) => c.id === active);
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = categories[(i + d + categories.length) % categories.length];
    onActive(next.id);
    rail.current?.querySelector<HTMLButtonElement>(`[data-id="${next.id}"]`)?.focus();
  };
  let lastGroup: string | undefined;
  const current = categories.find((c) => c.id === active);
  return (
    <div className={['settings-backdrop', className].filter(Boolean).join(' ')} data-size={size} data-entrance={entrance} data-see-through={seeThrough || undefined}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="settings-shell" role="dialog" aria-modal="true" aria-label={title} id={id} ref={shell} onKeyDown={onTab}>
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
        <div className="settings-pane" role="tabpanel" aria-label={current?.label}>
          <header className="settings-pane-head">
            <div>
              <h2>{current?.label}</h2>
              {current?.hint ? <p>{current.hint}</p> : null}
            </div>
            <div className="settings-pane-actions">
              {actions}
              <button type="button" className="icon-button" aria-label={closeLabel} onClick={onClose}><CloseIcon size={14} /></button>
            </div>
          </header>
          <div className="settings-pane-body" ref={body}>{children}</div>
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
  /** Columns in slider mode (1 for a single stacked column), or 'auto' for as many as fit at minColumn wide. Dial mode always packs as many as fit. */
  columns?: 1 | 2 | 3 | 4 | 'auto';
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
  /** Dial only: a press without a drag (Return and Space too), e.g. to go to the next option. */
  onClick?: () => void;
  /** Dial only: 'stacked' (name and value under the knob, the default) or 'beside' (name and value to its right). */
  layout?: KnobLayout;
  /** Dial only: 'line' (the small hairline knob, the default) or 'hardware' (the raised Dial with its glowing arc). */
  look?: KnobLook;
}

/** One parameter, drawn as a Slider or a Knob with identical props, keys and screen-reader output. */
export function Param({ variant, format, unit, axis, effects, onClick, layout, look, ...rest }: ParamProps) {
  const grid = useContext(GridDisplay);
  const fallback = useContext(DisplayDefault);
  const mode = variant ?? grid ?? fallback;
  const display = format ? format(rest.value) : `${trimNum(rest.value, rest.step)}${unit ? ` ${unit}` : ''}`;
  return mode === 'dial'
    ? <Knob {...rest} axis={axis} effects={effects} display={display} onClick={onClick} layout={layout} look={look} />
    : <Slider {...rest} effects={effects} display={display} />;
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

export type KnobLayout = 'stacked' | 'beside';
/** The Dial's arcs. The value arc is painted with a gradient whose stops are --dial-arc-1..3 (each falling back to the
 *  one before, then the accent), so a plain theme sees one colour and a brand can run its colours along the arc.
 *  How far it reaches is not drawn here: the fill's dash and the tick's turn both read --dial-t (0 to 1) from the dial
 *  (dialVars), so they always land in the same frame (studio.css). */
function DialArcs({ size, id }: { size: number; id: string }) {
  const g = `dial-arc-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const r = size / 2 - 5, round = 2 * Math.PI * r, sweep = 0.75 * round, mid = size / 2;
  const ring = (cls: string, paint?: string, dash?: string) => <circle className={cls} cx={mid} cy={mid} r={r} strokeDasharray={dash} transform={`rotate(135 ${mid} ${mid})`} style={paint ? { stroke: paint } : undefined} />;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ '--dial-sweep': `${sweep}px`, '--dial-round': `${round}px` } as CSSProperties}>
      <defs>
        <linearGradient id={g} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={size} y2="0">
          <stop offset="0" style={{ stopColor: 'var(--dial-arc-1, var(--dial-accent, var(--accent)))' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--dial-arc-2, var(--dial-arc-1, var(--dial-accent, var(--accent))))' }} />
          <stop offset="1" style={{ stopColor: 'var(--dial-arc-3, var(--dial-arc-2, var(--dial-arc-1, var(--dial-accent, var(--accent)))))' }} />
        </linearGradient>
      </defs>
      {ring('dial-track', undefined, `${sweep} ${round}`)}{ring('dial-glow', `url(#${g})`)}{ring('dial-fill', `url(#${g})`)}
    </svg>
  );
}

/** The one value a Dial (or a hardware Knob) draws from: its fill and tick both read --dial-t. */
const dialVars = (t: number, size: number) => ({ width: size, height: size, '--dial-t': t }) as CSSProperties;

export type KnobLook = 'line' | 'hardware';

export interface KnobProps extends DragValue {
  /** A press without a drag (Return and Space too), e.g. to go to the next option. A drag never counts as one, and
   *  with a defaultValue the press waits a beat so a double-click (reset) never also counts as one. */
  onClick?: () => void;
  /** 'stacked' (default): name and value under the knob. 'beside': name and value to its right, like DialField. */
  layout?: KnobLayout;
  /** 'line' (default): the small hairline knob. 'hardware': the raised Dial, with its glowing arc and face. */
  look?: KnobLook;
  /** Hardware look: pixels across. Default 44. */
  size?: number;
}

/** What a knob tells a screen reader beyond its value: how its press and reset work. */
export function knobHint(onClick?: () => void, defaultValue?: number): string | undefined {
  const parts = [onClick ? 'Press Return for the next option' : '', defaultValue !== undefined ? 'Delete resets it' : ''].filter(Boolean);
  return parts.length ? `${parts.join('. ')}.` : undefined;
}

/** A small rotary knob, value inline below (or beside, with layout="beside"). Drag up or right to raise, down or left
 *  to lower (or set `axis`); the wheel turns it too, Shift for finer drags and bigger key steps. Double-click, Delete or
 *  Backspace resets to defaultValue; a press without a drag calls onClick. look="hardware" draws it as the Dial. */
function KnobBody(props: KnobProps) {
  const { label, value, min, max, display, effects = true, onClick, layout = 'stacked', look = 'line', size = 44, defaultValue, disabled } = props;
  const t = clamp((value - min) / (max - min || 1), 0, 1);
  const a0 = -135;
  const a = a0 + 270 * t;
  const dial = useRef<HTMLDivElement | null>(null);
  useLiveMark(dial, t);
  const [turning, setTurning] = useState(false);
  useEffectLayer(dial, 'spinner', { value: (((a / 360) % 1) + 1) % 1, active: turning }, effects && look === 'line');
  const drag = useDrag(props, look === 'hardware' ? 167 : 200);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  const click = () => { if (!onClick) return; clearTimeout(wait.current); wait.current = setTimeout(onClick, defaultValue === undefined ? 0 : 230); };
  const arc = (from: number, to: number) => {
    const r = 15;
    const p = (deg: number) => [20 + r * Math.sin((deg * Math.PI) / 180), 20 - r * Math.cos((deg * Math.PI) / 180)];
    const [x0, y0] = p(from);
    const [x1, y1] = p(to);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const arcId = useId();
  const hint = knobHint(onClick, defaultValue);
  const dialClass = look === 'hardware' ? 'knob-dial dial' : 'knob-dial';
  return (
    <div className="knob" data-layout={layout} data-look={look} data-disabled={disabled || undefined}>
      <div className={dialClass} role="slider" tabIndex={disabled ? -1 : 0} aria-label={label} aria-disabled={disabled || undefined}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={display} aria-description={hint}
        style={look === 'hardware' ? dialVars(t, size) : undefined} {...drag}
        ref={(node) => { drag.ref(node); dial.current = node; }}
        onPointerDown={(e) => { if (!disabled && e.button === 0) press.current = { x: e.clientX, y: e.clientY, moved: false }; setTurning(true); drag.onPointerDown(e); }}
        onPointerMove={(e) => {
          const p = press.current;
          if (p && !p.moved) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 3) return; p.moved = true; }
          drag.onPointerMove(e);
        }}
        onPointerUp={(e) => { const p = press.current; press.current = null; setTurning(false); drag.onPointerUp(e); if (p && !p.moved) click(); }}
        onPointerCancel={(e) => { press.current = null; setTurning(false); drag.onPointerCancel(e); }}
        onDoubleClick={() => { clearTimeout(wait.current); drag.onDoubleClick(); }}
        onKeyDown={(e) => {
          if (disabled) return;
          if ((e.key === 'Enter' || e.key === ' ') && onClick) { e.preventDefault(); onClick(); }
          else if ((e.key === 'Delete' || e.key === 'Backspace') && defaultValue !== undefined) { e.preventDefault(); props.onChange(defaultValue); }
          else drag.onKeyDown(e);
        }}>
        {look === 'hardware' ? (
          <>
            <DialArcs size={size} id={arcId} />
            <span className="dial-face" />
            <i className="dial-tick" aria-hidden="true" />
          </>
        ) : (
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d={arc(a0, 135)} className="knob-track" />
            {t > 0.002 ? <path d={arc(a0, a)} className="knob-fill" /> : null}
            <line x1="20" y1="20" x2={20 + 9 * Math.sin((a * Math.PI) / 180)} y2={20 - 9 * Math.cos((a * Math.PI) / 180)} className="knob-pointer" />
          </svg>
        )}
      </div>
      <span className="knob-text" aria-hidden="true"><span className="knob-label">{label}</span><span className="knob-value">{display}</span></span>
    </div>
  );
}
/** A small rotary knob (see KnobBody). Re-renders only when what it shows changes, so a ControlGrid of them stays
 *  smooth while one turns (steady). */
export const Knob = steady(KnobBody, 'Knob');

export interface DialProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  /** Default 0 to 100 in ones. */
  min?: number;
  max?: number;
  step?: number;
  /** Double-click, Delete or Backspace puts the dial back here. */
  defaultValue?: number;
  /** A click without a drag (Return and Space too), e.g. to go to the next option. */
  onClick?: () => void;
  /** The value in words, for screen readers. Default: the number. */
  display?: string;
  /** Pixels across. Keep one size in a row. Default 64. */
  size?: number;
  disabled?: boolean;
  /** What sits on its face: an icon or a short word. */
  children?: ReactNode;
}

/** A round, hardware-like dial: a glowing arc, a raised face and a tick that goes round it. Drag up or down, scroll, or
 *  use the arrow keys. For a tight row of parameters use Knob (through Param); this is the one to put up front. */
function DialBody({ label, value, onChange, min = 0, max = 100, step = 1, defaultValue, onClick, display, size = 64, disabled, children }: DialProps) {
  const v = clamp(value, min, max), t = (v - min) / (max - min || 1);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  const drag = useDrag({ label, value: v, min, max, step, display: display ?? String(v), onChange, defaultValue, disabled, axis: 'vertical' }, 167);
  const host = useRef<HTMLDivElement | null>(null);
  useLiveMark(host, t);
  // A click waits a beat when there is a reset, so a double-click never also counts as one.
  const click = () => { if (!onClick) return; clearTimeout(wait.current); wait.current = setTimeout(onClick, defaultValue === undefined ? 0 : 230); };
  const arcId = useId();
  return (
    <div className="dial" role="slider" tabIndex={disabled ? -1 : 0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={display}
      aria-description={knobHint(onClick, defaultValue)} aria-disabled={disabled || undefined} data-disabled={disabled || undefined} style={dialVars(t, size)} {...drag}
      ref={(node) => { drag.ref(node); host.current = node; }}
      onPointerDown={(e) => { if (!disabled) press.current = { x: e.clientX, y: e.clientY, moved: false }; drag.onPointerDown(e); }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p) return;
        if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 3) return;
        p.moved = true;
        drag.onPointerMove(e);
      }}
      onPointerUp={(e) => { const p = press.current; press.current = null; drag.onPointerUp(e); if (p && !p.moved) click(); }}
      onPointerCancel={(e) => { press.current = null; drag.onPointerCancel(e); }}
      onDoubleClick={() => { clearTimeout(wait.current); drag.onDoubleClick(); }}
      onKeyDown={(e) => {
        if (disabled) return;
        if ((e.key === 'Enter' || e.key === ' ') && onClick) { e.preventDefault(); onClick(); }
        else if ((e.key === 'Delete' || e.key === 'Backspace') && defaultValue !== undefined) { e.preventDefault(); onChange(defaultValue); }
        else drag.onKeyDown(e);
      }}>
      <DialArcs size={size} id={arcId} />
      <span className="dial-face">{children}</span>
      <i className="dial-tick" aria-hidden="true" />
    </div>
  );
}
/** A round, hardware-like dial (see DialBody). Re-renders only when what it shows changes (steady). */
export const Dial = steady(DialBody, 'Dial');

/** A dial with its name and value in words beside it. `show` is the value as the person reads it: "45%", "Off". */
export function DialField({ show, hint, size = 52, ...dial }: DialProps & { show: string; hint?: string }) {
  return (
    <span className="dial-field" data-disabled={dial.disabled || undefined} title={hint}>
      <Dial {...dial} size={size} display={dial.display ?? show} />
      <span className="dial-field-text" aria-hidden="true"><b>{dial.label}</b><small>{show}</small></span>
    </span>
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
