// MidiStatusChip is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e), on the .status-pill look and the --live, --info and --warn tokens.
//
// MidiStatusChip (7 Dec 2026, made for ozo's synth pages): a small pill for the top of any page you can play with a
// MIDI keyboard. It says what the page hears ("MIDI: KeyStep · ch 1") with a dot that lights for a moment on each
// note, or what to do next ("Turn on MIDI", "Connect a MIDI keyboard"). Given onClick it is a button that opens the
// app's MIDI settings; without, a plain status line. Brand-neutral: the app decides what the settings are.
// The activity dot flashes; under Reduce Motion it changes colour without the glow fade.

export type MidiChipState = 'unsupported' | 'off' | 'asking' | 'denied' | 'none' | 'on';

export interface MidiStatusChipProps {
  /** on: listening and an input is there; none: on, but no keyboard plugged in; off: MIDI switched off. */
  state: MidiChipState;
  /** What is heard while on, in plain words: "Arturia KeyStep", "All inputs (2)". */
  device?: string;
  /** The channel listened to: 'omni' (every channel) or 1 to 16. */
  channel?: number | 'omni';
  /** True for a moment after a note arrives: the dot lights. */
  active?: boolean;
  /** Opens the app's MIDI settings. Omit for a status line that is not a button. */
  onClick?: () => void;
  /** Replace the line (keep it short). */
  label?: string;
  /** Hover text. Defaults to the line plus "MIDI settings" when it is a button. */
  title?: string;
  className?: string;
}

/** "omni" or "ch 1". */
export const midiChannelLabel = (channel: number | 'omni' | undefined): string =>
  channel === undefined || channel === 'omni' || !(channel >= 1 && channel <= 16) ? 'omni' : `ch ${Math.round(channel)}`;

/** The chip's one line for a state. */
export function midiChipLabel({ state, device, channel }: Pick<MidiStatusChipProps, 'state' | 'device' | 'channel'>): string {
  switch (state) {
    case 'on': return `MIDI: ${device?.trim() || 'all inputs'} · ${midiChannelLabel(channel)}`;
    case 'none': return 'Connect a MIDI keyboard';
    case 'off': return 'Turn on MIDI';
    case 'asking': return 'Asking for MIDI…';
    case 'denied': return 'MIDI blocked in this browser';
    case 'unsupported': return 'No MIDI in this browser';
  }
}

export function MidiStatusChip({ state, device, channel, active = false, onClick, label, title, className }: MidiStatusChipProps) {
  const line = label ?? midiChipLabel({ state, device, channel });
  const cls = ['midi-chip', `is-${state}`, active && state === 'on' ? 'is-active' : '', onClick ? 'is-button' : '', className ?? ''].filter(Boolean).join(' ');
  const body = (
    <>
      <span className="midi-chip-dot" aria-hidden="true" />
      <span className="midi-chip-text">{line}</span>
    </>
  );
  if (!onClick) return <span className={cls} role="status" title={title ?? line}>{body}</span>;
  return (
    <button type="button" className={cls} onClick={onClick} title={title ?? `${line}. MIDI settings`} aria-label={`${line}. MIDI settings`} aria-haspopup="dialog">
      {body}
    </button>
  );
}
