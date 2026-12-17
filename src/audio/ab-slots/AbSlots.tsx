// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// AbSlots: two or more whole sets of settings side by side, A and B to start, up to eight. Press a letter to switch (the
// app level-matches the switch, so louder never wins), shift-press to copy the active slot there, + to add a copy of the
// active slot. A dot marks a slot whose sound changed since its preset loaded. Separate from bypass: a slot is a
// setting, bypass is the dry signal.
import type { CSSProperties, MouseEvent } from 'react';

export const AB_SLOT_NAMES = 'ABCDEFGH';
export const AB_SLOTS_MAX = 8;

export interface AbSlotsProps {
  /** How many slots there are (2..8). */
  count: number;
  active: number;
  /** Per slot: its sound changed since its preset loaded. */
  edited?: readonly boolean[];
  /** Per slot: a tooltip line, e.g. the preset in it. */
  titles?: readonly string[];
  onSwitch: (index: number) => void;
  /** Copy the active slot into this one (shift-press). */
  onCopy?: (index: number) => void;
  /** Add a slot, a copy of the active one. No + without it, or at eight. */
  onAdd?: () => void;
  /** The level trim of the last switch, dB, shown as "≈ -0.4 dB". */
  matchDb?: number | null;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** "≈ +1.2 dB": the trim a level-matched switch applied. */
export function abMatchText(db: number): string {
  const r = Math.round(db * 10) / 10;
  return `≈ ${r > 0 ? '+' : ''}${r.toFixed(1)} dB`;
}

export function AbSlots({ count, active, edited = [], titles = [], onSwitch, onCopy, onAdd, matchDb = null, compact = false, className, style }: AbSlotsProps) {
  const n = Math.max(1, Math.min(AB_SLOTS_MAX, count));
  const press = (i: number) => (e: MouseEvent) => (e.shiftKey && onCopy ? (i !== active ? onCopy(i) : undefined) : onSwitch(i));
  return (
    <span className={`ab-slots${className ? ` ${className}` : ''}`} role="radiogroup" aria-label="A/B slots" style={style}>
      {Array.from({ length: n }, (_, i) => {
        const name = AB_SLOT_NAMES[i];
        return (
          <button key={name} type="button" role="radio" aria-checked={i === active} className="ab-slot"
            aria-label={`Slot ${name}${edited[i] ? ', edited' : ''}`}
            title={`Slot ${name}${titles[i] ? `: ${titles[i]}` : ''}${onCopy && i !== active ? `. Shift-click: copy ${AB_SLOT_NAMES[active]} here` : ''}`}
            onClick={press(i)}>
            {name}{edited[i] ? <span className="ab-slot-dot" aria-hidden="true" /> : null}
          </button>
        );
      })}
      {onAdd && n < AB_SLOTS_MAX && !compact ? (
        <button type="button" className="ab-slot ab-slot-add" aria-label="Add a slot, a copy of this one" title="Add a slot" onClick={onAdd}>+</button>
      ) : null}
      {matchDb !== null && !compact ? <span className="ab-slots-match" title="Switching is level-matched: louder never wins">{abMatchText(matchDb)}</span> : null}
    </span>
  );
}
