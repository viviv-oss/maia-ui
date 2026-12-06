// maia-ui small chrome. Source: merope src/styles/base.css (.brand, .eyebrow, .status-pill, .field-fallback) and
// player.css (.equalizer, .transport, .play-button) @ snapshot/flow-engine (df1621e). PlayButton/Transport wrap that CSS.

import type { ReactNode } from 'react';
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon, StopIcon } from './Icons';

export function Brand({ name }: { name: string }) {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true" />
      {name}
    </span>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

export function StatusPill({ on = false, children }: { on?: boolean; children: ReactNode }) {
  return (
    <span className={on ? 'status-pill is-on' : 'status-pill'}>
      <span className="status-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

/** Three bars that bounce while something plays. Decorative. */
export function Equalizer() {
  return (
    <span className="equalizer" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** Merope's CSS fallback field: a slow drifting gradient. Use as the living background when there is no canvas. */
export function FieldBackdrop() {
  return <div className="field field-fallback" aria-hidden="true" />;
}

export interface PlayButtonProps {
  playing: boolean;
  onClick: () => void;
  /** What the button shows while playing: pause (resumable) or stop. */
  stopKind?: 'pause' | 'stop';
  small?: boolean;
  label?: { play: string; stop: string };
}

/** The one light, round button. Audio must only start from this click. */
export function PlayButton({ playing, onClick, stopKind = 'pause', small = false, label }: PlayButtonProps) {
  const names = label ?? { play: 'Play', stop: stopKind === 'stop' ? 'Stop' : 'Pause' };
  const Stop = stopKind === 'stop' ? StopIcon : PauseIcon;
  return (
    <button
      type="button"
      className={small ? 'play-button small' : 'play-button'}
      aria-label={playing ? names.stop : names.play}
      aria-pressed={playing}
      onClick={onClick}
    >
      {playing ? <Stop size={small ? 14 : 16} /> : <PlayIcon size={small ? 14 : 16} />}
    </button>
  );
}

export interface TransportProps extends PlayButtonProps {
  onPrevious?: () => void;
  onNext?: () => void;
}

export function Transport({ onPrevious, onNext, ...play }: TransportProps) {
  return (
    <div className="transport">
      {onPrevious ? (
        <button type="button" className="transport-button" aria-label="Previous" onClick={onPrevious}>
          <PreviousIcon size={14} />
        </button>
      ) : null}
      <PlayButton {...play} />
      {onNext ? (
        <button type="button" className="transport-button" aria-label="Next" onClick={onNext}>
          <NextIcon size={14} />
        </button>
      ) : null}
    </div>
  );
}
