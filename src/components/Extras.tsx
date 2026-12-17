// maia-ui components built here (not in Merope), in Merope's style: Keycap, ChoiceList, Collapsible, CopyButton,
// Meter, LevelMeter, ScopeFrame, StepPads. Style source: merope src/styles/player.css + prefs.css @ snapshot/flow-engine (df1621e).

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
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
      <div className="focus-ring-box output-log-box">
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
    </div>
  );
}

// Split out (15 Dec 2026, docs/PARADIGM.md): Meter, StepPads, LevelMeter and ScopeFrame are in src/audio. Re-exported
// here so imports of this file keep working.
export * from '../audio/meter/Meter';
export * from '../audio/step-pads/StepPads';
export * from '../audio/level-meter/LevelMeter';
export * from '../audio/scope-frame/ScopeFrame';
