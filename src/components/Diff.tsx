// DiffView: two texts side by side, line by line, for a review. New in maia-ui, in the look of merope @ snapshot/flow-engine
// (df1621e); first used by the docs tool's public-copy review.
// The rows come from diffRows (src/diff.ts) or any server that builds the same shape. A page without React can draw the same markup
// with diff.css: .diff-view > .diff-head + .diff-row[data-kind] > .diff-cell[data-side] > .diff-n + .diff-text.
import type { ReactNode } from 'react';
import type { DiffRow, DiffSide } from '../diff';

export interface DiffViewProps {
  rows: DiffRow[];
  /** The table's name, for screen readers. */
  label: string;
  leftLabel?: ReactNode;
  rightLabel?: ReactNode;
  /** Long runs of unchanged lines fold to this many lines of context on each side (0: show everything). */
  context?: number;
}

const KIND_WORD = { same: 'unchanged', changed: 'changed', removed: 'only on the left', added: 'only on the right' } as const;

function Cell({ side, s }: { side: 'left' | 'right'; s: DiffSide | null }) {
  return (
    <span className="diff-cell" data-side={side} data-empty={s ? undefined : 'true'} role="cell">
      <span className="diff-n" aria-hidden="true">{s?.n ?? ''}</span>
      <span className="diff-text">{s?.text ?? ''}</span>
    </span>
  );
}

/** Which rows show: every changed row, and up to `context` unchanged rows around each; the rest fold into a count. */
export function foldRows(rows: DiffRow[], context: number): (DiffRow | { folded: number })[] {
  if (!context) return rows;
  const keep = rows.map((r) => r.kind !== 'same');
  const near = rows.map((_, i) => keep.slice(Math.max(0, i - context), i + context + 1).some(Boolean));
  const out: (DiffRow | { folded: number })[] = [];
  let run = 0;
  rows.forEach((r, i) => {
    if (near[i]) { if (run) { out.push({ folded: run }); run = 0; } out.push(r); } else run++;
  });
  if (run) out.push({ folded: run });
  return out;
}

export function DiffView({ rows, label, leftLabel = 'Before', rightLabel = 'After', context = 0 }: DiffViewProps) {
  return (
    <div className="diff-view" role="table" aria-label={label}>
      <div className="diff-head" role="row">
        <span role="columnheader">{leftLabel}</span>
        <span role="columnheader">{rightLabel}</span>
      </div>
      {foldRows(rows, context).map((r, i) => ('folded' in r
        ? <div key={i} className="diff-fold" role="row"><span role="cell">{r.folded} unchanged line{r.folded === 1 ? '' : 's'}</span></div>
        : <div key={i} className="diff-row" data-kind={r.kind} role="row" aria-label={KIND_WORD[r.kind]}><Cell side="left" s={r.left} /><Cell side="right" s={r.right} /></div>))}
    </div>
  );
}
