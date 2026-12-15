// maia-ui components built here (not in Merope), in Merope's style: Keycap, ChoiceList, Collapsible, CopyButton,
// Meter, LevelMeter, ScopeFrame, StepPads. Style source: merope src/styles/player.css + prefs.css @ snapshot/flow-engine (df1621e).

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { CheckIcon, ChevronUpIcon, CopyIcon } from './Icons';
import { useFinding } from './FindBar';
import { inside } from '../inside';

export function Keycap({ children }: { children: ReactNode }) {
  return <kbd className="keycap">{children}</kbd>;
}

export interface Choice {
  id: string;
  name: string;
  /** Keyboard shortcut shown as a keycap. The app wires the key itself. */
  key?: string;
  /** Glow colour of the dot when chosen. */
  color?: string;
}

export interface ChoiceListProps {
  label: string;
  choices: readonly Choice[];
  value: string;
  onChange: (id: string) => void;
}

/** Pick one of a few named things (moods, presets, modes). Each is a toggle button, so screen readers hear "pressed". */
export function ChoiceList({ label, choices, value, onChange }: ChoiceListProps) {
  return (
    <div className="choice-list" role="group" aria-label={label}>
      {choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          className="choice"
          aria-pressed={choice.id === value}
          style={choice.color ? ({ '--choice-color': choice.color } as CSSProperties) : undefined}
          onClick={() => onChange(choice.id)}
        >
          <span className="choice-dot" aria-hidden="true" />
          <span className="choice-name">{choice.name}</span>
          {choice.key ? <Keycap>{choice.key}</Keycap> : null}
        </button>
      ))}
    </div>
  );
}

export interface CollapsibleProps {
  /** Plain text: it is the button's accessible name. */
  title: string;
  /** Shown on the right of the header before the chevron (badges, a count). Read as the button's description, not its name. */
  meta?: ReactNode;
  defaultOpen?: boolean;
  /** Controlled: with `open`, the parent owns whether it is open and hears changes through `onOpenChange`. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A press outside it closes it (a picker that should get out of the way). */
  closeOnOutside?: boolean;
  /** Mount children only while open (cheaper for long lists). Defaults to true. */
  lazy?: boolean;
  /** Remember open or closed on this machine under this name (localStorage `maia:collapsible:<name>`). The saved choice beats `defaultOpen`. */
  storageKey?: string;
  /** Buttons in the header row after the chevron (a pop-out, say): kept out of the toggle, so they never toggle it.
   *  Use small IconButtons; they line up with the chevron. */
  actions?: ReactNode;
  children: ReactNode;
}

const COLLAPSIBLE_PREFIX = 'maia:collapsible:';
type CollapsibleStore = Pick<Storage, 'getItem' | 'setItem'>;
const collapsibleStore = (): CollapsibleStore | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
/** The remembered state for a name: true open, false closed, undefined when nothing is saved (or storage is off). */
export function collapsibleRemembered(key: string, store: CollapsibleStore | null = collapsibleStore()): boolean | undefined {
  try { const v = store?.getItem(COLLAPSIBLE_PREFIX + key); return v === '1' ? true : v === '0' ? false : undefined; } catch { return undefined; }
}
export function rememberCollapsible(key: string, open: boolean, store: CollapsibleStore | null = collapsibleStore()): void {
  try { store?.setItem(COLLAPSIBLE_PREFIX + key, open ? '1' : '0'); } catch { /* private mode: it lasts until reload */ }
}

export function Collapsible({ title, meta, defaultOpen = false, open: openProp, onOpenChange, closeOnOutside = false, lazy = true, storageKey, actions, children }: CollapsibleProps) {
  const [own, setOwn] = useState(() => (storageKey ? collapsibleRemembered(storageKey) : undefined) ?? defaultOpen);
  const open = openProp ?? own;
  const setOpen = (f: boolean | ((o: boolean) => boolean)) => {
    const next = typeof f === 'function' ? f(open) : f;
    if (openProp === undefined) setOwn(next);
    if (storageKey) rememberCollapsible(storageKey, next);
    onOpenChange?.(next);
  };
  const id = useId();
  const finding = useFinding();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!closeOnOutside || !open) return;
    const away = (e: PointerEvent) => {
      if (inside(e, root.current)) return;
      if (openProp === undefined) setOwn(false);
      onOpenChange?.(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [closeOnOutside, open, openProp, onOpenChange]);
  return (
    <div className="collapsible" ref={root}>
      <h3 className="collapsible-heading">
        <button
          type="button"
          className="collapsible-head"
          aria-expanded={open}
          aria-controls={id}
          aria-labelledby={`${id}-title`}
          aria-describedby={meta ? `${id}-meta` : undefined}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="collapsible-title" id={`${id}-title`}>{title}</span>
          {meta ? <span className="collapsible-meta" id={`${id}-meta`}>{meta}</span> : null}
          <span className="collapsible-chevron" aria-hidden="true">
            <ChevronUpIcon size={12} />
          </span>
        </button>
        {actions ? <span className="collapsible-actions">{actions}</span> : null}
      </h3>
      <div className="collapsible-body" id={id} data-open={open} inert={!open}>
        <div>{!lazy || open || finding ? children : null}</div>
      </div>
    </div>
  );
}

export function GroupLabel({ children }: { children: ReactNode }) {
  return <div className="group-label">{children}</div>;
}

export interface CopyButtonProps {
  /** Text to copy, or a function that builds it at click time. */
  text: string | (() => string);
  label?: string;
  doneLabel?: string;
  wide?: boolean;
  /** How long the confirmation shows, in ms. */
  holdMs?: number;
  onCopied?: () => void;
  /** Accessible name when several copy buttons share a view ("Copy MX @ 10"), so each says what it copies. The
   *  visible label stays short; the done state is announced either way. */
  ariaLabel?: string;
}

/** Outline pill that copies to the clipboard and quietly confirms, with a polite live region. */
export function CopyButton({
  text,
  label = 'Copy',
  doneLabel = 'Copied',
  wide = false,
  holdMs = 1500,
  onCopied,
  ariaLabel,
}: CopyButtonProps) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = () => {
    const value = typeof text === 'function' ? text() : text;
    void navigator.clipboard?.writeText(value).catch(() => {});
    setDone(true);
    onCopied?.();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), holdMs);
  };
  return (
    <>
      <button
        type="button"
        className={wide ? 'outline-pill wide copy-button' : 'outline-pill copy-button'}
        data-done={done}
        aria-label={ariaLabel ? (done ? `${ariaLabel}: ${doneLabel}` : ariaLabel) : undefined}
        onClick={copy}
      >
        {done ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
        {done ? doneLabel : label}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {done ? 'Copied to clipboard' : ''}
      </span>
    </>
  );
}

export type OutputLogStatus = 'idle' | 'running' | 'done' | 'failed';

export interface OutputLogProps {
  /** Accessible name and visible title: what this output is ("Output of stage.py list"). */
  label: string;
  /** The output so far, one entry per line. The log keeps only the last `max`. */
  lines: string[];
  status?: OutputLogStatus;
  /** Words for the status ("exit 0", "stopped"); announced politely when it changes. Defaults to the status. */
  statusText?: string;
  /** Lines kept on screen (older ones drop off the top). */
  max?: number;
  /** Tallest the body grows before it scrolls, in px. */
  maxHeight?: number;
  /** Shown while there are no lines. */
  empty?: ReactNode;
  /** Extra controls in the head (a Stop or Clear button). */
  actions?: ReactNode;
}

const STATUS_WORDS: Record<OutputLogStatus, string> = { idle: 'not run yet', running: 'running', done: 'done', failed: 'failed' };

/** A command's live output: monospace, stays pinned to the newest line while you are at the bottom (scroll up to
 *  read and it stops following), keyboard-scrollable (the body takes focus), and only the status is announced, so a
 *  screen reader is not flooded with every line. No animation runs under Reduce Motion. */
export function OutputLog({ label, lines, status = 'idle', statusText, max = 500, maxHeight = 260, empty = 'No output yet.', actions }: OutputLogProps) {
  const body = useRef<HTMLPreElement>(null);
  const pinned = useRef(true);
  const id = useId();
  const shown = lines.length > max ? lines.slice(-max) : lines;
  const onScroll = () => {
    const el = body.current;
    if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
  };
  useLayoutEffect(() => {
    const el = body.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight; // a jump, never a smooth scroll
  }, [shown.length, shown[shown.length - 1]]);
  const words = statusText ?? STATUS_WORDS[status];
  return (
    <div className="output-log" data-status={status}>
      <div className="output-log-head">
        <span className="output-log-dot" aria-hidden="true" />
        <span className="output-log-title" id={`${id}-t`}>{label}</span>
        <span className="output-log-status" role="status" aria-live="polite">{words}</span>
        {actions ? <span className="output-log-actions">{actions}</span> : null}
      </div>
      <pre
        ref={body}
        className="output-log-body"
        role="log"
        aria-live="off"
        aria-labelledby={`${id}-t`}
        tabIndex={0}
        style={{ maxHeight }}
        onScroll={onScroll}
      >
        {shown.length ? shown.join('\n') : <span className="output-log-empty">{empty}</span>}
      </pre>
    </div>
  );
}

/** A 2px level bar, 0..1. */
/** A level bar. `orientation="vertical"` stands it up (a channel VU): it fills from the bottom and takes its
 *  height from the parent (or `length` px). `peak` draws a hold line. */
export function Meter({ value, label, orientation = 'horizontal', peak, length }: {
  value: number;
  label: string;
  orientation?: 'horizontal' | 'vertical';
  peak?: number;
  length?: number;
}) {
  const v = Math.min(1, Math.max(0, value));
  const vertical = orientation === 'vertical';
  const p = peak === undefined ? null : Math.min(1, Math.max(0, peak));
  const style: CSSProperties | undefined = length ? (vertical ? { height: length } : { width: length }) : undefined;
  return (
    <div className="meter" data-orientation={vertical ? 'vertical' : undefined} role="meter" aria-label={label}
      aria-orientation={vertical ? 'vertical' : undefined} aria-valuemin={0} aria-valuemax={1} aria-valuenow={v} style={style}>
      <span className="meter-fill" style={{ transform: vertical ? `scaleY(${v})` : `scaleX(${v})` }} />
      {p !== null ? <span className="meter-peak" style={vertical ? { bottom: `${p * 100}%` } : { left: `${p * 100}%` }} /> : null}
    </div>
  );
}

export interface StepLane {
  id: string;
  label: string;
  /** One value per step: 0 is off, anything above 0 is on, drawn brighter the closer it is to 1 (a velocity). */
  steps: readonly number[];
  /** Any CSS colour for the lit pads of this lane (an app's own channel colour). */
  color?: string;
  /** Dims the lane (a muted channel). */
  muted?: boolean;
}

export interface StepPadsProps {
  label: string;
  lanes: readonly StepLane[];
  /** The step that is playing, lit down every lane. */
  playhead?: number | null;
  /** Steps per beat; the first pad of each beat is accented. Default 4. */
  beat?: number;
  /** Called when a pad is pressed (click, Space or Enter). Without it the pads are read-only. */
  onToggle?: (lane: string, step: number) => void;
  /** Pad edge in px. Default 28. */
  size?: number;
}

/** A grid of step pads, a lane per row (a drum machine or a grid controller's view). One pad takes focus at a
 *  time; arrows move it, Home and End go to the ends of a lane, Space or Enter presses the pad. */
export function StepPads({ label, lanes, playhead = null, beat = 4, onToggle, size = 28 }: StepPadsProps) {
  const id = useId();
  const steps = Math.max(0, ...lanes.map((l) => l.steps.length));
  const [focus, setFocus] = useState<[number, number]>([0, 0]);
  const grid = useRef<HTMLDivElement>(null);
  const readOnly = !onToggle;
  const move = (lane: number, step: number) => {
    const l = Math.min(lanes.length - 1, Math.max(0, lane)), s = Math.min(steps - 1, Math.max(0, step));
    setFocus([l, s]);
    grid.current?.querySelector<HTMLButtonElement>(`[data-pad="${l}-${s}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const [l, s] = focus;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [l - 1, s], ArrowDown: [l + 1, s], ArrowLeft: [l, s - 1], ArrowRight: [l, s + 1], Home: [l, 0], End: [l, steps - 1],
    };
    const to = moves[e.key];
    if (!to) return;
    e.preventDefault();
    move(to[0], to[1]);
  };
  return (
    <div ref={grid} className="step-pads" role="grid" aria-label={label} aria-readonly={readOnly || undefined} onKeyDown={onKey}
      style={{ '--pad': `${size}px`, '--pad-steps': steps } as CSSProperties}>
      {lanes.map((lane, li) => (
        <div key={lane.id} className="step-lane" role="row" data-muted={lane.muted || undefined}
          style={lane.color ? ({ '--pad-on': lane.color } as CSSProperties) : undefined}>
          <span className="step-lane-label" role="rowheader" id={`${id}-${li}`}>{lane.label}</span>
          {Array.from({ length: steps }, (_, si) => {
            const v = lane.steps[si] ?? 0;
            const [fl, fs] = focus;
            return (
              <span key={si} role="gridcell" className="step-cell">
                <button
                  type="button"
                  className="step-pad"
                  data-pad={`${li}-${si}`}
                  data-on={v > 0 || undefined}
                  data-beat={si % beat === 0 || undefined}
                  data-now={playhead === si || undefined}
                  aria-pressed={v > 0}
                  aria-disabled={readOnly || undefined}
                  aria-label={`${lane.label}, step ${si + 1}`}
                  tabIndex={li === fl && si === fs ? 0 : -1}
                  style={{ '--pad-level': v } as CSSProperties}
                  onFocus={() => setFocus([li, si])}
                  onClick={readOnly ? undefined : () => onToggle(lane.id, si)}
                />
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Linear amplitude (0..1, 1 = full scale) to dBFS, held at `floor` for silence. */
export function levelDb(linear: number, floor = -60): number {
  if (!(linear > 0)) return floor;
  return Math.max(floor, Math.min(0, 20 * Math.log10(linear)));
}

/** Where a dBFS value sits on a meter from `floor` (0) to 0 dBFS (1). */
export const levelPosition = (db: number, floor = -60): number => Math.min(1, Math.max(0, (db - floor) / -floor));

export interface LevelMeterProps {
  label: string;
  /** Linear RMS level 0..1 (what the bar shows). */
  level: number;
  /** Linear peak 0..1, drawn as a tick and named to screen readers. */
  peak?: number;
  /** The quietest dBFS the meter shows. Default -60. */
  floor?: number;
  /** dBFS from which the bar and the peak turn warm. Default -3. */
  hot?: number;
  /** Show the dB readout beside the bar. Default true. */
  showValue?: boolean;
}

/** An audio level meter in dBFS: an RMS bar, an optional peak tick and a readout. Read-only, role meter. */
export function LevelMeter({ label, level, peak, floor = -60, hot = -3, showValue = true }: LevelMeterProps) {
  const db = levelDb(level, floor);
  const pk = peak === undefined ? null : levelDb(peak, floor);
  const silent = db <= floor;
  const fmt = (v: number) => (v <= floor ? 'silent' : `${Math.round(v)} dB`);
  const text = pk === null ? fmt(db) : `${fmt(db)}, peak ${fmt(pk)}`;
  return (
    <div className="level-meter" data-hot={(pk ?? db) >= hot ? '' : undefined}>
      <div className="level-meter-track" role="meter" aria-label={label} aria-valuemin={floor} aria-valuemax={0}
        aria-valuenow={Math.round(db)} aria-valuetext={text}>
        <span className="level-meter-fill" style={{ transform: `scaleX(${levelPosition(db, floor)})` }} />
        {pk !== null && pk > floor ? <span className="level-meter-peak" style={{ left: `${levelPosition(pk, floor) * 100}%` }} /> : null}
      </div>
      {showValue ? <span className="level-meter-value" aria-hidden="true">{silent ? '−∞' : Math.round(db)}</span> : null}
    </div>
  );
}

/** Quiet glass window around a canvas (spectrum, waveform). The caller draws into the canvas. */
export function ScopeFrame({
  label,
  height = 120,
  canvasRef,
}: {
  label?: string;
  height?: number;
  canvasRef: Ref<HTMLCanvasElement>;
}) {
  return (
    <div className="scope-frame" style={{ height }}>
      <canvas ref={canvasRef} />
      {label ? <span className="scope-label">{label}</span> : null}
    </div>
  );
}
