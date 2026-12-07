// TryBar is new in maia-ui (not in merope), on the field and hairline tokens of merope @ snapshot/flow-engine (df1621e). A small floating bar for
// "try it, then keep it": while something is being tried (a theme under the pointer, a preset), the bar floats at the bottom
// with what is being tried, Use This and Cancel, so the picker can close and the thing can be played. A chevron folds it to a chip.
import { useState, type ReactNode } from 'react';

export interface TryBarProps {
  /** What is being tried ("Gruvbox Dark"). The bar is not drawn when this is empty. */
  trying: string | null | undefined;
  onUse: () => void;
  onCancel: () => void;
  /** Words on the keep button (default "Use This"). */
  useLabel?: string;
  /** What the bar is about, for the group name ("Theme"). */
  label?: string;
  /** Extra controls between the name and the buttons. */
  children?: ReactNode;
}

export function TryBar({ trying, onUse, onCancel, useLabel = 'Use This', label = 'Trying', children }: TryBarProps) {
  const [folded, setFolded] = useState(false);
  if (!trying) return null;
  if (folded) {
    return (
      <div className="try-bar folded" role="group" aria-label={`${label}: trying ${trying}`}>
        <button type="button" className="try-chip" aria-expanded={false} onClick={() => setFolded(false)}>{trying}</button>
      </div>
    );
  }
  return (
    <div className="try-bar" role="group" aria-label={`${label}: trying ${trying}`}>
      <span className="try-name"><span className="try-label">{label}</span> {trying}</span>
      {children}
      <button type="button" className="try-use" onClick={onUse}>{useLabel}</button>
      <button type="button" className="try-cancel" onClick={onCancel}>Cancel</button>
      <button type="button" className="try-fold" aria-expanded={true} aria-label="Fold this bar" onClick={() => setFolded(true)}>▾</button>
    </div>
  );
}
