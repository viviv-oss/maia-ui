// ChangeConfirm is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// ChangeConfirm (new in maia-ui, 7 Dec 2026): a confirm dialog that names exactly what will change before anything
// does. Each row is one thing ("Live deployment": from → to); a permanent change says so in words; Cancel has focus
// on open (so Return never says yes by accident); the confirm button names the action and is disabled while it runs;
// an error stays inside the dialog. Brand-neutral, built on Dialog.
import { useRef, type ReactNode } from 'react';
import { Dialog } from './Overlays';

export interface ChangeRow {
  /** What changes, in plain words ("Live deployment", "Custom domain"). */
  label: string;
  /** What it is now (left out for something new). */
  from?: ReactNode;
  /** What it will be. */
  to: ReactNode;
}

export interface ChangeConfirmProps {
  open: boolean;
  title: string;
  /** One sentence on what happens, above the rows. */
  summary?: ReactNode;
  changes: readonly ChangeRow[];
  /** Can't be undone: a plain warning, and the confirm button is marked destructive. */
  permanent?: boolean;
  /** Words for the permanent warning. */
  permanentText?: ReactNode;
  /** The confirm button names the action ("Roll back ozo-fm"), never "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  /** While the change runs: the buttons are disabled and the confirm button says so. */
  busy?: boolean;
  busyLabel?: string;
  /** Shown in the dialog when the change failed. */
  error?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

export const PERMANENT_TEXT = "This can't be undone.";

/** The words a screen reader hears for one row ("Live deployment: abc123 to def456"). */
export const changeText = (r: { label: string; from?: unknown; to: unknown }) =>
  `${r.label}: ${r.from === undefined || r.from === null || r.from === '' ? '' : `${String(r.from)} to `}${String(r.to)}`;

export function ChangeConfirm({
  open, title, summary, changes, permanent = false, permanentText = PERMANENT_TEXT, confirmLabel, cancelLabel = 'Cancel',
  busy = false, busyLabel = 'Working…', error, onConfirm, onCancel, children,
}: ChangeConfirmProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open={open}
      title={title}
      role="alertdialog"
      onClose={() => { if (!busy) onCancel(); }}
      dismissable={!busy}
      initialFocus={cancel}
      width={520}
      actions={
        <>
          <button ref={cancel} type="button" className="outline-pill" disabled={busy} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={permanent ? 'solid-pill danger' : 'solid-pill'} disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </>
      }
    >
      <div className="change-confirm" data-permanent={permanent || undefined}>
        {summary ? <p className="change-confirm-summary">{summary}</p> : null}
        <dl className="change-confirm-rows">
          {changes.map((r, i) => (
            <div key={`${r.label}-${i}`} className="change-confirm-row">
              <dt>{r.label}</dt>
              <dd>
                {r.from !== undefined && r.from !== null && r.from !== '' ? (
                  <><span className="change-confirm-from">{r.from}</span><span className="change-confirm-arrow" aria-label="to">→</span></>
                ) : <span className="change-confirm-new">new</span>}
                <span className="change-confirm-to">{r.to}</span>
              </dd>
            </div>
          ))}
        </dl>
        {permanent ? <p className="change-confirm-permanent" role="note">{permanentText}</p> : null}
        {children}
        {error ? <p className="change-confirm-error" role="alert">{error}</p> : null}
      </div>
    </Dialog>
  );
}
