// New in maia-ui, 7 Dec 2026. RailColumns: columns that grow out of a left rail, like a column browser (Finder's column
// view, turned to sit beside a nav). Column 1 lists the groups, column 2 the items of the chosen group, column 3 the
// chosen item's own controls. The app owns what is open and what goes in each column; this draws the strip of columns,
// each with a head (title, a back button), and folds the earliest columns to a narrow glyph header when the strip does not
// fit, so a deep path still works on a tablet. Escape inside the strip closes the last column (onUp).
// `float` draws the strip over the page (a shadow, nothing moves); without it the strip is a flex item and pushes.
// Brand-neutral: tokens only. Nothing moves under Reduce Motion or Performance mode.
import type { KeyboardEvent, ReactNode } from 'react';
import { IconButton } from './Buttons';

export interface RailColumnProps {
  /** Names the column for a screen reader and heads it. */
  title: string;
  /** A small glyph (16 px) shown in the head, and alone when the column is folded. */
  icon?: ReactNode;
  /** Width in px when open. Default 216. */
  width?: number;
  /** Folded to a narrow glyph header (48 px); pressing it opens the column again through onUnfold. */
  folded?: boolean;
  onUnfold?: () => void;
  /** Shows a back button in the head. */
  onBack?: () => void;
  /** Tools at the right of the head. */
  tools?: ReactNode;
  children?: ReactNode;
}

export const RAIL_COLUMN_FOLDED = 48;

/** One column of a RailColumns strip. */
export function RailColumn({ title, icon, width = 216, folded = false, onUnfold, onBack, tools, children }: RailColumnProps) {
  if (folded) {
    return (
      <section className="rail-column" data-folded="" style={{ width: RAIL_COLUMN_FOLDED }} aria-label={title}>
        <button type="button" className="rail-column-fold" onClick={onUnfold} aria-label={`Open ${title}`} title={title}>{icon}</button>
      </section>
    );
  }
  return (
    <section className="rail-column" style={{ width }} aria-label={title}>
      <header className="rail-column-head">
        {onBack ? <IconButton size="sm" aria-label={`Back from ${title}`} onClick={onBack}><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg></IconButton> : null}
        {icon ? <span className="rail-column-icon" aria-hidden="true">{icon}</span> : null}
        <h3 className="rail-column-title">{title}</h3>
        {tools ? <span className="rail-column-tools">{tools}</span> : null}
      </header>
      <div className="rail-column-body">{children}</div>
    </section>
  );
}

/** How many of the first columns fold so `widths` fit in `room` px (the last column never folds). Pure. */
export function foldCount(widths: readonly number[], room: number): number {
  let total = widths.reduce((a, b) => a + b, 0);
  let n = 0;
  while (total > room && n < widths.length - 1) { total -= widths[n] - RAIL_COLUMN_FOLDED; n += 1; }
  return n;
}

export interface RailColumnsProps {
  /** Names the strip, e.g. "Pops". */
  label: string;
  /** Draw over the page with a shadow instead of beside it. */
  float?: boolean;
  /** Escape: close the last column. */
  onUp?: () => void;
  className?: string;
  children: ReactNode;
}

/** The strip: put RailColumns in it. */
export function RailColumns({ label, float = false, onUp, className, children }: RailColumnsProps) {
  const onKey = (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Escape' && onUp) { e.preventDefault(); onUp(); } };
  return <div className={['rail-columns', className].filter(Boolean).join(' ')} data-float={float ? '' : undefined} role="group" aria-label={label} onKeyDown={onKey}>{children}</div>;
}
