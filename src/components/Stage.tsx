// FullscreenStage and the play-surface class are new in maia-ui (not in merope), on the field and hairline tokens of merope @ snapshot/flow-engine (df1621e).
//
// PLAY_SURFACE: put this class on anything played with fingers (keys, pads, an XY pad). It stops the browser's own touch
// behaviour: no text selection band sweeping across the page, no long-press callout or menu, no double-tap zoom, no tap flash.
// ScaleKeys and NotePads already carry it.
//
// FullscreenStage: a button-opened full-screen view of one playing surface (a keyboard) for more room to play with fingers.
// Covers the screen (CSS, so it works on an iPad too); a small floating rail sits at the top with Exit, a Controls button that
// pops a panel down (presets, octave, volume: whatever `controls` holds) and a clear way back (Exit, or Escape).
import { useEffect, useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export const PLAY_SURFACE = 'play-surface';

export interface FullscreenStageProps {
  /** Show the stage; when false only `children` are not drawn (the app draws its inline version). */
  active: boolean;
  onExit: () => void;
  /** The surface (a keyboard); it fills the stage. */
  children: ReactNode;
  /** What pops down from the rail: presets, octave, volume, All notes off. */
  controls?: ReactNode;
  /** Name for screen readers and the rail (default "Full screen"). */
  label?: string;
}

export function FullscreenStage({ active, onExit, children, controls, label = 'Full screen' }: FullscreenStageProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => { if (active) setOpen(false); }, [active]);
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (open) setOpen(false); else onExit();
    };
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [active, open, onExit]);
  if (!active) return null;
  const stage = (
    <div className="fs-stage" role="dialog" aria-modal="true" aria-label={label}>
      <div className="fs-rail" role="toolbar" aria-label={`${label} controls`}>
        {controls ? (
          <button type="button" className="fs-btn" aria-expanded={open} aria-controls={`${id}-pop`} onClick={() => setOpen((o) => !o)}>Controls {open ? '▴' : '▾'}</button>
        ) : null}
        <button type="button" className="fs-btn fs-exit" onClick={onExit}>Exit full screen</button>
      </div>
      {open && controls ? <div className="fs-pop" id={`${id}-pop`}>{controls}</div> : null}
      <div className="fs-body">{children}</div>
    </div>
  );
  // On the body, so no page or panel above it (sidebars, docks, pops) can sit over it and no transformed parent can shrink it.
  return typeof document === 'undefined' ? stage : createPortal(stage, document.body);
}
