// OnAirDot and StationCard are new in maia-ui (not in merope), on the .status-pill dot and the glass card tokens of
// merope src/styles/base.css @ snapshot/flow-engine (df1621e).
//
// Made for ozo fm's stations (6 Dec 2026): channels you tune to, each always playing.
// - OnAirDot: a small light with words. "live" (a broadcast on air: red, slow pulse), "synced" (made in the browser on a
//   shared clock: the live green, slow pulse), "off" (grey, still). Still under Reduce Motion and Performance mode.
//   Named for screen readers (role img with its label); the words can show beside it too.
// - StationCard: one station in a list. Its dot, title, what it plays, what is on now, an optional loop progress bar
//   and a Tune in button (a link with href, a button with onTune). The current station says so (aria-current) and
//   its button reads "Listening". The whole card is an article named by its title.
import { useId, type ReactNode } from 'react';
import { LinkButton, PillButton } from './Buttons';
import { Progress } from './Forms';

export type OnAirState = 'live' | 'synced' | 'off';

/** The words for each state, when no label is given. */
export const ON_AIR_WORDS: Record<OnAirState, string> = { live: 'On air', synced: 'Playing now', off: 'Off air' };

export interface OnAirDotProps {
  state: OnAirState;
  /** What a screen reader hears, and the text shown with `showLabel`. Defaults to ON_AIR_WORDS. */
  label?: string;
  /** Show the words beside the dot. Default false (the dot alone, still named). */
  showLabel?: boolean;
  className?: string;
}

export function OnAirDot({ state, label, showLabel = false, className }: OnAirDotProps) {
  const words = label ?? ON_AIR_WORDS[state];
  return (
    <span className={className ? `on-air ${className}` : 'on-air'} data-state={state} role="img" aria-label={words}>
      <span className="on-air-dot" aria-hidden="true" />
      {showLabel ? <span className="on-air-words" aria-hidden="true">{words}</span> : null}
    </span>
  );
}

export interface StationCardProps {
  title: string;
  /** What the station plays, in a few words. */
  line?: ReactNode;
  state: OnAirState;
  /** The dot's words (default from the state). */
  stateLabel?: string;
  /** What is on now (a now-playing line). */
  now?: ReactNode;
  /** How far round its loop (0..1); omit for no bar. */
  progress?: number;
  /** The progress bar's words for screen readers ("stop 2 of 4, 3:10 of 12:40"). */
  progressText?: string;
  /** Tune in by link (a station page) ... */
  href?: string;
  /** ... or by a callback (a picker). */
  onTune?: () => void;
  /** The button's words. Default "Tune in". */
  tuneLabel?: string;
  /** This is the station playing here: the card is marked and its button reads "Listening". */
  current?: boolean;
  className?: string;
}

export function StationCard({ title, line, state, stateLabel, now, progress, progressText, href, onTune, tuneLabel = 'Tune in', current = false, className }: StationCardProps) {
  const id = useId();
  const cls = ['station-card', current ? 'is-current' : '', className ?? ''].filter(Boolean).join(' ');
  const words = current ? 'Listening' : tuneLabel;
  const aria = current ? `Listening to ${title}` : `${tuneLabel}: ${title}`;
  return (
    <article className={cls} data-state={state} aria-labelledby={id} aria-current={current ? 'true' : undefined}>
      <div className="station-card-head">
        <OnAirDot state={state} label={stateLabel} showLabel />
        <h3 id={id} className="station-card-title">{title}</h3>
      </div>
      {line ? <p className="station-card-line">{line}</p> : null}
      {now ? <p className="station-card-now">{now}</p> : null}
      {progress !== undefined ? <Progress label={`${title}: loop`} value={progress} display={progressText} bare glow={false} effects={false} tone="live" /> : null}
      <div className="station-card-act">
        {href !== undefined
          ? <LinkButton href={href} variant="pill" size="sm" aria-label={aria}>{words}</LinkButton>
          : <PillButton size="sm" pressed={current} onClick={onTune} aria-label={aria}>{words}</PillButton>}
      </div>
    </article>
  );
}
