// maia-ui Transport: previous, play and next. Source: merope src/styles/player.css @ snapshot/flow-engine (df1621e), wrapped as a component here;
// split out of Chrome.tsx (15 Dec 2026, docs/PARADIGM.md).
import { NextIcon, PreviousIcon } from '../../components/Icons';
import { PlayButton, type PlayButtonProps } from '../play-button/PlayButton';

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
