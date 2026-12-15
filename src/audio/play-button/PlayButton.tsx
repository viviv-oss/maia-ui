// maia-ui PlayButton: the one light, round button that starts audio. Source: merope src/styles/player.css @ snapshot/flow-engine (df1621e), wrapped as a component here;
// split out of Chrome.tsx (15 Dec 2026, docs/PARADIGM.md).
import { PauseIcon, PlayIcon, StopIcon } from '../../components/Icons';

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
