// maia-ui Meter: a level bar, built here (not in Merope) in its style; split out of Extras.tsx (15 Dec 2026, docs/PARADIGM.md).
// Style source merope src/styles/player.css @ snapshot/flow-engine (df1621e).
import { type CSSProperties } from 'react';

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
