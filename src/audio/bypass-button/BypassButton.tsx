// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// BypassButton: the plugin's bypass, as a pill with a power glyph and a word. Off it is quiet ("Bypass"); on it lights
// amber and says "Bypassed", so nobody misses that they are hearing the dry signal. It sits at the right end of the
// header in every plugin. The app ties it to the host's bypass parameter.
import type { CSSProperties } from 'react';
import { PowerIcon } from '../../components/Icons';

export interface BypassButtonProps {
  on: boolean;
  onChange: (on: boolean) => void;
  /** The key the app binds, for the tooltip and the name. Default "B". */
  shortcut?: string;
  /** Glyph only, for a very narrow header. */
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function BypassButton({ on, onChange, shortcut = 'B', compact = false, className, style }: BypassButtonProps) {
  const key = shortcut ? ` (${shortcut})` : '';
  return (
    <button type="button" className={`bypass-button${className ? ` ${className}` : ''}`} aria-pressed={on} onClick={() => onChange(!on)}
      aria-label={`Bypass${key}, ${on ? 'on: you hear the dry signal' : 'off'}`} title={`Bypass${key}`} style={style}>
      <PowerIcon size={13} />
      {compact ? null : <span className="bypass-button-word">{on ? 'Bypassed' : 'Bypass'}</span>}
    </button>
  );
}
