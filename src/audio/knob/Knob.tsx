// maia-ui Knob: a small rotary knob for one parameter, built here (not in Merope); split out of Studio.tsx (15 Dec 2026, docs/PARADIGM.md). Style source
// merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).

import { useEffect, useId, useRef, useState } from 'react';
import { useEffectLayer } from '../../components/Effects';
import { steady, useLiveMark } from '../../components/HardwareSlider';
import { knobHint } from '../../inputs/dial/Dial';
import { DialArcs, dialVars } from '../../lib/dialArcs';
import { clamp, useDrag, type DragValue } from '../../lib/drag';
import { isMenuPress, paramMenuHandlers } from '../param-menu/ParamMenu';

export type KnobLayout = 'stacked' | 'beside';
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

/** The characters a beside-layout knob keeps for its value: never fewer than 6, and never fewer than the widest value it
 *  has shown, so "99 %" to "100 %" doesn't push what sits next to it (17 Dec 2026, "the dial jumping at 100"). Pure. */
export function knobValueChars(display: string, widestSoFar = 0): number {
  return Math.max(6, widestSoFar, [...display].length);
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
  const widest = useRef(0);
  widest.current = knobValueChars(display, widest.current);
  const hint = knobHint(onClick, defaultValue);
  const dialClass = look === 'hardware' ? 'knob-dial dial' : 'knob-dial';
  const menu = paramMenuHandlers(props);
  return (
    <div className="knob" data-layout={layout} data-look={look} data-disabled={disabled || undefined}>
      <div className={dialClass} role="slider" tabIndex={disabled ? -1 : 0} aria-label={label} aria-disabled={disabled || undefined}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={display} aria-description={hint}
        style={look === 'hardware' ? dialVars(t, size) : undefined} {...drag}
        ref={(node) => { drag.ref(node); dial.current = node; }}
        onContextMenu={menu.onContextMenu}
        onPointerDown={(e) => { if (isMenuPress(e)) return; if (!disabled && e.button === 0) press.current = { x: e.clientX, y: e.clientY, moved: false }; setTurning(true); drag.onPointerDown(e); }}
        onPointerMove={(e) => {
          const p = press.current;
          if (p && !p.moved) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 3) return; p.moved = true; }
          drag.onPointerMove(e);
        }}
        onPointerUp={(e) => { const p = press.current; press.current = null; setTurning(false); drag.onPointerUp(e); if (p && !p.moved) click(); }}
        onPointerCancel={(e) => { press.current = null; setTurning(false); drag.onPointerCancel(e); }}
        onDoubleClick={() => { clearTimeout(wait.current); drag.onDoubleClick(); }}
        onKeyDown={(e) => {
          if (menu.menuKey(e) || disabled) return;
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
      <span className="knob-text" aria-hidden="true"><span className="knob-label">{label}</span><span className="knob-value"
        style={layout === 'beside' ? { minWidth: `${widest.current}ch` } : undefined}>{display}</span></span>
    </div>
  );
}
/** A small rotary knob (see KnobBody). Re-renders only when what it shows changes, so a ControlGrid of them stays
 *  smooth while one turns (steady). */
export const Knob = steady(KnobBody, 'Knob');
