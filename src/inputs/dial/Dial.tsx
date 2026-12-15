// maia-ui Dial and DialField: a round, hardware-like knob, built here (not in Merope); split out of Studio.tsx (15 Dec 2026, docs/PARADIGM.md). Style source
// merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { steady, useLiveMark } from '../../components/HardwareSlider';
import { clamp, useDrag } from '../../lib/drag';

/** What a knob tells a screen reader beyond its value: how its press and reset work. */
export function knobHint(onClick?: () => void, defaultValue?: number): string | undefined {
  const parts = [onClick ? 'Press Return for the next option' : '', defaultValue !== undefined ? 'Delete resets it' : ''].filter(Boolean);
  return parts.length ? `${parts.join('. ')}.` : undefined;
}

/** The Dial's arcs. The value arc is painted with a gradient whose stops are --dial-arc-1..3 (each falling back to the
 *  one before, then the accent), so a plain theme sees one colour and a brand can run its colours along the arc.
 *  How far it reaches is not drawn here: the fill's dash and the tick's turn both read --dial-t (0 to 1) from the dial
 *  (dialVars), so they always land in the same frame (studio.css). */
export function DialArcs({ size, id }: { size: number; id: string }) {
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
export const dialVars = (t: number, size: number) => ({ width: size, height: size, '--dial-t': t }) as CSSProperties;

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
