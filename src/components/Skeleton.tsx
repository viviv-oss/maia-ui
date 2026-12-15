// Skeleton is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Skeleton is new in maia-ui (15 Dec 2026).
// A loading placeholder: a few lines, each narrower than the last, so the block reads like a paragraph and a slow source
// never leaves a hole in a panel. Hairline lines with a faint holo spectrum shimmer drifting across them and a calm,
// rippling pulse; still under reduced motion, Calm or Performance mode. Hidden from assistive tech by default (the
// surrounding UI already says what is loading); give it a label and it becomes a status whose text (visually hidden,
// maia's shared .visually-hidden) a screen reader announces. No aria-busy: on a live region it holds the announcement back.
import type { CSSProperties } from 'react';

export interface SkeletonProps {
  /** Number of lines (default 3, clamped 1..50). */
  rows?: number;
  /** Name it ("Loading files") to announce it as a status; without one it is aria-hidden (default). */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Line widths in percent: 88, 74, 60, ... stepping down by 14 so the block reads like a paragraph; never below `min`
 *  (default 30). `rows` is rounded and clamped to 1..50; a non-number gives the default 3. */
export function skeletonWidths(rows: number, min = 30): number[] {
  const n = Number.isFinite(rows) ? Math.min(50, Math.max(1, Math.round(rows))) : 3;
  return Array.from({ length: n }, (_, i) => Math.max(min, 88 - i * 14));
}

export function Skeleton({ rows = 3, label, className, style }: SkeletonProps) {
  const a11y = label ? { role: 'status' } : { 'aria-hidden': true };
  return (
    <div className={['skeleton', className].filter(Boolean).join(' ')} style={style} {...a11y}>
      {label ? <span className="visually-hidden">{label}</span> : null}
      {skeletonWidths(rows).map((w, n) => <i key={n} className="skeleton-line" aria-hidden="true" style={{ width: `${w}%` }} />)}
    </div>
  );
}
