// LiveInputBadge is new in maia-ui (not in merope), on the .status-pill and --error tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e).
//
// LiveInputBadge (6 Dec 2026, made for ozo's sample-anything engine): the privacy light for a page that is listening
// to a microphone, a line input, a browser tab or the system sound. While anything is live it shows a red dot, what
// is live ("Live: Microphone, Tab audio"), a short promise of where the sound goes ("In memory only. Nothing leaves
// this device.") and a Stop button per input, so the person can always cut it in one press. With nothing live it shows
// the idle line, or nothing. It is a polite live region, so a screen reader hears when an input opens or closes.
// The dot pulses slowly; under Reduce Motion it stays still and solid.
import type { ReactNode } from 'react';

export type LiveInputKind = 'mic' | 'line' | 'tab' | 'system' | 'bus' | 'other';

export interface LiveInput {
  id: string;
  kind: LiveInputKind;
  /** What it is, in plain words ("Microphone", "Tab audio", "Master bus"). */
  label: string;
}

export interface LiveInputBadgeProps {
  inputs: readonly LiveInput[];
  /** Stop one input. Omit to show no Stop buttons. */
  onStop?: (id: string) => void;
  /** Where the sound goes, shown while anything is live. */
  note?: ReactNode;
  /** Shown when nothing is live; omit to render nothing then. */
  idle?: ReactNode;
  className?: string;
}

/** Kinds that hear the outside world (a device or another app): these get the red light. */
export const PRIVATE_KINDS: readonly LiveInputKind[] = ['mic', 'line', 'tab', 'system'];

/** True when any input hears the outside world. */
export const liveIsPrivate = (inputs: readonly LiveInput[]): boolean => inputs.some((i) => PRIVATE_KINDS.includes(i.kind));

/** The one-line summary a screen reader hears: "Live: Microphone and Tab audio", or "Nothing live". */
export function liveInputSummary(inputs: readonly LiveInput[]): string {
  if (!inputs.length) return 'Nothing live';
  const names = inputs.map((i) => i.label);
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Live: ${list}`;
}

export function LiveInputBadge({ inputs, onStop, note = 'In memory only. Nothing leaves this device.', idle, className }: LiveInputBadgeProps) {
  const on = inputs.length > 0;
  const priv = liveIsPrivate(inputs);
  const cls = ['live-input', on ? 'is-on' : '', priv ? 'is-private' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <div className={cls} role="status" aria-live="polite">
      {on ? (
        <>
          <span className="live-input-dot" aria-hidden="true" />
          <span className="live-input-what">{liveInputSummary(inputs)}</span>
          {note && <span className="live-input-note">{note}</span>}
          {onStop && inputs.map((i) => (
            <button key={i.id} type="button" className="live-input-stop" onClick={() => onStop(i.id)} aria-label={`Stop ${i.label}`}>
              Stop {inputs.length > 1 ? i.label : ''}
            </button>
          ))}
        </>
      ) : idle ? <span className="live-input-idle">{idle}</span> : null}
    </div>
  );
}
