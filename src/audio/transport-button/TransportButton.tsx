// TransportButton is new in maia-ui (not in merope), on its PlayButton and StopIcon @ snapshot/flow-engine (df1621e). Made 7 Dec 2026 for ozo's global transport: one always-visible pill that stops and
// starts everything that is playing in an app, with how many sources are playing, a small master meter, and a Panic
// for when stopping is not enough. Brand-neutral: the app decides what "everything" is; this only draws and reports.
//
// States: 'playing' (press stops), 'stopped' (press starts what was playing; a Panic button shows beside it) and
// 'idle' (nothing is playing and nothing is held: the press does nothing and the pill is dim).
// Panic: hold the pill for `panicHoldMs` (default 700), or press the Panic button. The pill never starts audio by
// itself: it only calls onToggle / onPanic from a press.
// The meter reads `getLevel()` (0..1) about 20 times a second, only while playing, on screen and the tab visible, and
// writes it straight to the DOM (no React re-render).
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { PauseIcon, PlayIcon, StopIcon } from '../../components/Icons';

export type TransportState = 'playing' | 'stopped' | 'idle';

/** What the pill says: "3 playing", "Paused · 3 held", "Silent". */
export function transportWords(state: TransportState, count: number): string {
  if (state === 'playing') return count === 1 ? '1 playing' : `${count} playing`;
  if (state === 'stopped') return count > 0 ? `Paused · ${count} held` : 'Paused';
  return 'Silent';
}

/** A linear level (RMS or peak, 0..1) as the meter's fill, 0..1: -60 dB is empty, 0 dB is full. */
export function transportMeter(level: number): number {
  if (!(level > 0)) return 0;
  const db = 20 * Math.log10(Math.min(1, level));
  return Math.max(0, Math.min(1, (db + 60) / 60));
}

export interface TransportButtonProps {
  state: TransportState;
  /** How many sources are playing (state 'playing') or held to resume (state 'stopped'). */
  count: number;
  /** A press: pause everything when playing (each source keeps its place), play it again when paused. */
  onToggle: () => void;
  /** Stop: end and reset everything (a source starts from the top). Shown beside the pill while something plays or is held. */
  onStop?: () => void;
  /** Hard stop and reset every voice (long press, or the Panic button). */
  onPanic: () => void;
  /** 0..1 master level, read while playing. */
  getLevel?: () => number;
  /** Hold time that counts as Panic, in ms. Default 700. */
  panicHoldMs?: number;
  /** The tooltip (what Stop all covers and what it does not). */
  title?: string;
  /** A name for the group; default "Master transport". */
  label?: string;
  /** Hide the words and keep the icon, count and meter (a narrow bar). */
  compact?: boolean;
  /** Extra controls after the pill. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function TransportButton({ state, count, onToggle, onStop, onPanic, getLevel, panicHoldMs = 700, title, label = 'Master transport', compact = false, children, className, style }: TransportButtonProps) {
  const root = useRef<HTMLDivElement>(null);
  const getter = useRef(getLevel);
  getter.current = getLevel;
  const hold = useRef<{ timer: number; fired: boolean } | null>(null);
  const words = transportWords(state, count);
  const action = state === 'playing' ? 'Pause all' : state === 'stopped' ? 'Play again' : 'Nothing is playing';

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const write = (v: number) => el.style.setProperty('--master-transport-level', v.toFixed(3));
    if (state !== 'playing' || !getter.current) { write(0); return; }
    let visible = true, id = 0;
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    io?.observe(el);
    const tick = () => {
      if (visible && !document.hidden) { try { write(transportMeter(getter.current?.() ?? 0)); } catch { write(0); } }
      id = window.setTimeout(tick, 50);
    };
    tick();
    return () => { clearTimeout(id); io?.disconnect(); write(0); };
  }, [state]);

  useEffect(() => () => { if (hold.current) clearTimeout(hold.current.timer); }, []);

  const down = () => {
    if (hold.current) clearTimeout(hold.current.timer);
    const h = { fired: false, timer: 0 };
    h.timer = window.setTimeout(() => { h.fired = true; onPanic(); }, panicHoldMs);
    hold.current = h;
  };
  const up = () => { if (hold.current) clearTimeout(hold.current.timer); };
  const click = () => {
    const h = hold.current; hold.current = null;
    if (h?.fired) return; // the long press already was Panic
    onToggle();
  };

  const cls = ['master-transport', `is-${state}`, compact && 'is-compact', className].filter(Boolean).join(' ');
  return (
    <div ref={root} role="group" aria-label={label} className={cls} style={style} title={title}>
      <button type="button" className="master-transport-main" aria-label={`${action}. ${words}. Hold for Panic.`} aria-disabled={state === 'idle' || undefined}
        onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onClick={click}>
        <span className="master-transport-icon" aria-hidden="true">{state === 'playing' ? <PauseIcon size={14} /> : <PlayIcon size={14} />}</span>
        <span className="master-transport-words" aria-live="polite">{compact ? String(count) : words}</span>
        <span className="master-transport-meter" aria-hidden="true"><span className="master-transport-meter-fill" /></span>
      </button>
      {onStop && state !== 'idle' ? <button type="button" className="master-transport-stop" aria-label="Stop: end everything and reset it to the start" title="Stop: end everything and reset it to the start" onClick={onStop}><StopIcon size={13} /></button> : null}
      {state === 'stopped' ? <button type="button" className="master-transport-panic" aria-label="Panic: hard stop and reset every voice" onClick={onPanic}>Panic</button> : null}
      {children}
    </div>
  );
}
