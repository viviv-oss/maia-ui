// maia-ui StepPads: lanes of step pads, built here (not in Merope) in its style; split out of Extras.tsx (15 Dec 2026, docs/PARADIGM.md).
// Style source merope src/styles/player.css @ snapshot/flow-engine (df1621e).
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

export interface StepLane {
  id: string;
  label: string;
  /** One value per step: 0 is off, anything above 0 is on, drawn brighter the closer it is to 1 (a velocity). */
  steps: readonly number[];
  /** Any CSS colour for the lit pads of this lane (an app's own channel colour). */
  color?: string;
  /** Dims the lane (a muted channel). */
  muted?: boolean;
}

export interface StepPadsProps {
  label: string;
  lanes: readonly StepLane[];
  /** The step that is playing, lit down every lane. */
  playhead?: number | null;
  /** Steps per beat; the first pad of each beat is accented. Default 4. */
  beat?: number;
  /** Called when a pad is pressed (click, Space or Enter). Without it the pads are read-only. */
  onToggle?: (lane: string, step: number) => void;
  /** Pad edge in px. Default 28. */
  size?: number;
}

/** A grid of step pads, a lane per row (a drum machine or a grid controller's view). One pad takes focus at a
 *  time; arrows move it, Home and End go to the ends of a lane, Space or Enter presses the pad. */
export function StepPads({ label, lanes, playhead = null, beat = 4, onToggle, size = 28 }: StepPadsProps) {
  const id = useId();
  const steps = Math.max(0, ...lanes.map((l) => l.steps.length));
  const [focus, setFocus] = useState<[number, number]>([0, 0]);
  const grid = useRef<HTMLDivElement>(null);
  const readOnly = !onToggle;
  const move = (lane: number, step: number) => {
    const l = Math.min(lanes.length - 1, Math.max(0, lane)), s = Math.min(steps - 1, Math.max(0, step));
    setFocus([l, s]);
    grid.current?.querySelector<HTMLButtonElement>(`[data-pad="${l}-${s}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const [l, s] = focus;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [l - 1, s], ArrowDown: [l + 1, s], ArrowLeft: [l, s - 1], ArrowRight: [l, s + 1], Home: [l, 0], End: [l, steps - 1],
    };
    const to = moves[e.key];
    if (!to) return;
    e.preventDefault();
    move(to[0], to[1]);
  };
  return (
    <div ref={grid} className="step-pads" role="grid" aria-label={label} aria-readonly={readOnly || undefined} onKeyDown={onKey}
      style={{ '--pad': `${size}px`, '--pad-steps': steps } as CSSProperties}>
      {lanes.map((lane, li) => (
        <div key={lane.id} className="step-lane" role="row" data-muted={lane.muted || undefined}
          style={lane.color ? ({ '--pad-on': lane.color } as CSSProperties) : undefined}>
          <span className="step-lane-label" role="rowheader" id={`${id}-${li}`}>{lane.label}</span>
          {Array.from({ length: steps }, (_, si) => {
            const v = lane.steps[si] ?? 0;
            const [fl, fs] = focus;
            return (
              <span key={si} role="gridcell" className="step-cell">
                <button
                  type="button"
                  className="step-pad"
                  data-pad={`${li}-${si}`}
                  data-on={v > 0 || undefined}
                  data-beat={si % beat === 0 || undefined}
                  data-now={playhead === si || undefined}
                  aria-pressed={v > 0}
                  aria-disabled={readOnly || undefined}
                  aria-label={`${lane.label}, step ${si + 1}`}
                  tabIndex={li === fl && si === fs ? 0 : -1}
                  style={{ '--pad-level': v } as CSSProperties}
                  onFocus={() => setFocus([li, si])}
                  onClick={readOnly ? undefined : () => onToggle(lane.id, si)}
                />
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
