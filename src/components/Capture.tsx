// maia-ui component built here (not in Merope), in Merope's style: CaptureButton, the "keep what I just played"
// button of a look-back buffer (like a DAW's Capture MIDI), with a ring that fills as the buffer does. Style source:
// the .outline-pill and --live light of merope src/styles/base.css @ snapshot/flow-engine (df1621e).

import { useId, type CSSProperties } from 'react';

export interface CaptureButtonProps {
  /** Save what the buffer holds now. */
  onCapture: () => void;
  /** Button words. Default "Capture". */
  label?: string;
  /** Seconds the look-back buffer holds now (0..window). */
  held?: number;
  /** The buffer's window in seconds. 0 or absent: the buffer is off, and the caption says `offText`. */
  window?: number;
  /** Caption while the buffer is off. Default "look-back off". */
  offText?: string;
  /** Caption verb while on. Default "listening back" (say "watching back" for video). */
  verb?: string;
  /** A save is under way: the button reads "Saving…" and is disabled. */
  busy?: boolean;
  /** The key that also captures, for aria-keyshortcuts and the caption ("Shift+R"). */
  shortcut?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Fraction of the window the buffer holds, 0..1 (0 when the buffer is off). Exported for tests and custom meters. */
export function captureFill(held: number | undefined, window: number | undefined): number {
  return window && window > 0 ? clamp01((held ?? 0) / window) : 0;
}

/** A record-style button with a ring meter around its dot: the ring fills as the look-back buffer fills and glows
 *  while it listens. Under it, a quiet caption ("listening back 42 s of 60", or `offText`) that is the button's
 *  description, so a screen reader hears what a press keeps. The caption is not a live region (it ticks every
 *  second); announce the saved result yourself. */
export function CaptureButton({ onCapture, label = 'Capture', held, window, offText = 'look-back off', verb = 'listening back', busy = false, shortcut, disabled, size = 'md' }: CaptureButtonProps) {
  const id = useId();
  const on = !!window && window > 0;
  const fill = captureFill(held, window);
  const caption = on ? `${verb} ${Math.round(clamp01((held ?? 0) / window!) * window!)} s of ${window}` : offText;
  return (
    <span className="capture" data-on={on ? 'true' : undefined} style={{ '--capture-fill': fill.toFixed(3) } as CSSProperties}>
      <button type="button" className={`capture-button outline-pill btn-${size}`} onClick={onCapture} disabled={disabled || busy}
        aria-describedby={`${id}-c`} aria-keyshortcuts={shortcut} aria-busy={busy || undefined}>
        <span className="capture-ring" aria-hidden="true"><span className="capture-dot" /></span>
        <span className="capture-label">{busy ? 'Saving…' : label}</span>
      </button>
      <span id={`${id}-c`} className="capture-caption">{caption}{shortcut ? ` · ${shortcut}` : ''}</span>
    </span>
  );
}
