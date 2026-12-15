// FormRow is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Row and Field are new in maia-ui (15 Dec 2026): two layouts for a labelled control.
//  - Row: a settings row. Title and a one-line hint on the left, the control on the right; the control drops under the
//    text when the row is narrow. Rows in a run are split by a soft hairline.
//  - Field: a stacked form field. Label, control, hint, spaced by --label-gap. The label is wired to the control through
//    the id Field hands to its render function, and the hint's id comes too, for aria-describedby.
// When the control inside has focus, a thin holo spectrum edge lights the start side (still under reduced motion or Calm).
import { useId, type CSSProperties, type ReactNode } from 'react';

const shown = (n: ReactNode) => n != null && n !== false && n !== '';
const cls = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export interface RowProps {
  title: ReactNode;
  /** One short line under the title. */
  hint?: ReactNode;
  /** The control(s) on the right. The row becomes a group named by the title, but the title is not a <label>: still give
   *  the control its own accessible name (most maia controls take a label prop; usually the title's words). */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function Row({ title, hint, children, className, style }: RowProps) {
  const id = useId();
  const hasControls = shown(children), hasHint = shown(hint);
  // With controls, the row is a named group: the title names it and the hint describes it, so a screen reader hears
  // both when it enters the control. Without controls it is plain text.
  const group = hasControls
    ? { role: 'group', 'aria-labelledby': `${id}-title`, 'aria-describedby': hasHint ? `${id}-hint` : undefined }
    : {};
  return (
    <div className={cls('form-row', className)} style={style} {...group}>
      <div className="form-row-text">
        <span className="form-row-title" id={`${id}-title`}>{title}</span>
        {hasHint && <small className="form-row-hint" id={`${id}-hint`}>{hint}</small>}
      </div>
      {hasControls && <div className="form-row-actions">{children}</div>}
    </div>
  );
}

export interface FieldProps {
  label: ReactNode;
  /** One short line under the control. */
  hint?: ReactNode;
  /** Render the control with the id (for the label) and, when there is a hint, the hint's id (for aria-describedby). */
  children: (id: string, hintId?: string) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function Field({ label, hint, children, className, style }: FieldProps) {
  const id = useId();
  const hintId = shown(hint) ? `${id}-hint` : undefined;
  return (
    <div className={cls('form-field', className)} style={style}>
      <label className="form-field-label" htmlFor={id}>{label}</label>
      {children(id, hintId)}
      {hintId && <small className="form-field-hint" id={hintId}>{hint}</small>}
    </div>
  );
}
