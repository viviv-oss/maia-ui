// maia-ui component built here (not in Merope), in Merope's style (the glass, hairline and --live tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e)). HoldPad: on only while held, snaps back on release (DJ and
// stream effects: "hold for echo freeze"). New 6 Dec 2026 for ozo's FX macro tool. Pointer (captured, so sliding off doesn't stick it), Space or Enter while focused, or an
// optional key anywhere on the page. A held pad is aria-pressed="true".
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { captureDrag } from '../lib/dragLock';

export interface HoldPadProps {
  label: string;
  /** Small text under the label: what it does, or its MIDI mapping ("CC 21", "Not mapped"). */
  hint?: ReactNode;
  /** Called with true on press and false on release (never twice in a row with the same value). */
  onHold: (held: boolean) => void;
  /** A key that holds the pad from anywhere on the page (single character, e.g. "q"); ignored while typing in a field. */
  hotkey?: string;
  /** Show as held without touching it (e.g. a MIDI note is holding it). */
  held?: boolean;
  /** Highlighted as the control being MIDI-learned. */
  learning?: boolean;
  disabled?: boolean;
}

export function HoldPad({ label, hint, onHold, hotkey, held: heldOutside = false, learning = false, disabled = false }: HoldPadProps) {
  const [held, setHeld] = useState(false);
  const cur = useRef(false);
  const cb = useRef(onHold);
  cb.current = onHold;
  const set = (v: boolean) => { if (cur.current === v || (v && disabled)) return; cur.current = v; setHeld(v); cb.current(v); };

  useEffect(() => {
    if (!hotkey) return;
    const typing = (e: KeyboardEvent) => e.target instanceof Element && !!e.target.closest('input, select, textarea, [contenteditable]');
    const down = (e: KeyboardEvent) => { if (e.key.toLowerCase() === hotkey.toLowerCase() && !e.repeat && !e.metaKey && !e.ctrlKey && !typing(e)) set(true); };
    const up = (e: KeyboardEvent) => { if (e.key.toLowerCase() === hotkey.toLowerCase()) set(false); };
    const blur = () => set(false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, [hotkey, disabled]);
  // Never leave a pad stuck on when the component goes away.
  useEffect(() => () => { if (cur.current) cb.current(false); }, []);

  const on = held || heldOutside;
  return (
    <button type="button" className={`hold-pad${on ? ' is-held' : ''}${learning ? ' is-learning' : ''}`} aria-pressed={on} disabled={disabled}
      aria-keyshortcuts={hotkey}
      onPointerDown={(e) => { captureDrag(e); set(true); }}
      onPointerUp={() => set(false)} onPointerCancel={() => set(false)} onLostPointerCapture={() => set(false)}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(true); } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') set(false); }}
      onBlur={() => set(false)}>
      <span className="hold-pad-label">{label}</span>
      {hint !== undefined && <span className="hold-pad-hint">{hint}</span>}
      {hotkey && <kbd className="hold-pad-key">{hotkey.toUpperCase()}</kbd>}
    </button>
  );
}

/** A row or grid of pads. */
export function PadGrid({ columns = 4, label, children }: { columns?: number; label: string; children: ReactNode }) {
  return <div className="pad-grid" role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>{children}</div>;
}
