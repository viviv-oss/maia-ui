// maia-ui small chrome. Source: merope src/styles/base.css (.brand, .eyebrow, .status-pill, .field-fallback) and
// player.css (.equalizer, .transport, .play-button) @ snapshot/flow-engine (df1621e). PlayButton/Transport wrap that CSS.

import type { ReactNode } from 'react';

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

/** Merope's CSS fallback field: a slow drifting gradient. Use as the living background when there is no canvas. */
export function FieldBackdrop() {
  return <div className="field field-fallback" aria-hidden="true" />;
}

// Split out (15 Dec 2026, docs/PARADIGM.md): Equalizer, PlayButton and Transport are in src/audio. Re-exported here
// so imports of this file keep working.
export * from '../audio/equalizer/Equalizer';
export * from '../audio/play-button/PlayButton';
export * from '../audio/transport/Transport';
