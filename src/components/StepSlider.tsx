// StepSlider is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// StepSlider is new in maia-ui (15 Dec 2026).
// A discrete slider over named stops (Off / Low / Medium / High): the hairline track of maia's Slider with one dot per
// stop, filled up to the current one, which is the slider's thumb. One focusable role="slider" whose aria-valuetext is
// the stop's name; arrows step, PageUp / PageDown move a quarter of the stops, Home / End jump, and a press or a drag
// on the track lands on the nearest stop. Focus draws the holo spectrum ring around the thumb. Use it for three to
// about seven ordered levels; Segmented suits unordered choices and Slider continuous numbers.
import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { Option } from './Controls';
import { captureDrag } from '../lib/dragLock';

/** Index of the stop whose value is `value`; the first stop when it matches none. */
export function stepSliderIndex(steps: ReadonlyArray<{ value: string }>, value: string): number {
  return Math.max(0, steps.findIndex((s) => s.value === value));
}

/** Clamp an index to the stops; -1 when there are none. */
export function stepSliderClamp(i: number, count: number): number {
  return count <= 0 ? -1 : Math.min(count - 1, Math.max(0, i));
}

/** The index a key moves to from `idx`, or null when the key isn't a slider key. Right / Up go forward, Left / Down
 *  back; PageUp / PageDown move a quarter of the stops (at least one); Home / End go to the ends. */
export function stepSliderKey(key: string, idx: number, count: number): number | null {
  const big = Math.max(1, Math.round(count / 4));
  switch (key) {
    case 'ArrowRight': case 'ArrowUp': return stepSliderClamp(idx + 1, count);
    case 'ArrowLeft': case 'ArrowDown': return stepSliderClamp(idx - 1, count);
    case 'PageUp': return stepSliderClamp(idx + big, count);
    case 'PageDown': return stepSliderClamp(idx - big, count);
    case 'Home': return stepSliderClamp(0, count);
    case 'End': return stepSliderClamp(count - 1, count);
    default: return null;
  }
}

/** How far along the track stop `idx` sits, 0..100. A single stop sits at the start. */
export function stepSliderPercent(idx: number, count: number): number {
  return count > 1 ? (stepSliderClamp(idx, count) / (count - 1)) * 100 : 0;
}

/** The stop nearest a point `fraction` (0..1) of the way along the track. */
export function stepSliderNearest(fraction: number, count: number): number {
  if (count <= 1) return stepSliderClamp(0, count);
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  return stepSliderClamp(Math.round(f * (count - 1)), count);
}

/** The value a key moves the slider to, or null when the key does nothing or the stop wouldn't change (so a host's
 *  onChange is never called with the same value, and other keys are left to the page). */
export function stepSliderNext(steps: ReadonlyArray<{ value: string }>, value: string, key: string): string | null {
  const next = stepSliderKey(key, stepSliderIndex(steps, value), steps.length);
  if (next == null || next < 0) return null;
  const v = steps[next]!.value;
  return v === value ? null : v;
}

export interface StepSliderProps<T extends string> {
  /** Names the slider (and shows above it unless `hideLabel`). */
  label: string;
  /** The stops, in order. The value is the `value` of the selected one. */
  steps: readonly Option<T>[];
  /** The selected stop's value; an unknown value shows the first stop. */
  value: T;
  /** Called with the new stop's value; never with the current one. */
  onChange: (value: T) => void;
  /** Each stop's name under its dot. */
  showLabels?: boolean;
  /** Hide the label row (the slider is still named). */
  hideLabel?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function StepSlider<T extends string>({ label, steps, value, onChange, showLabels = false, hideLabel = false, disabled, className, style }: StepSliderProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const count = steps.length;
  const idx = count ? stepSliderIndex(steps, value) : -1;
  const current = idx >= 0 ? steps[idx] : undefined;
  const go = (i: number) => {
    const n = stepSliderClamp(i, count);
    if (n >= 0 && steps[n]!.value !== value) onChange(steps[n]!.value);
  };
  const at = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    return r && r.width > 0 ? stepSliderNearest((clientX - r.left) / r.width, count) : idx;
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const next = stepSliderKey(e.key, idx, count);
    if (next == null) return;
    e.preventDefault();
    e.stopPropagation();
    go(next);
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    dragging.current = true;
    captureDrag(e);
    root.current?.focus();
    go(at(e.clientX));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => { if (dragging.current) go(at(e.clientX)); };
  const onUp = () => { dragging.current = false; };
  const cls = ['step-slider', hideLabel && 'bare', className].filter(Boolean).join(' ');
  return (
    <div
      ref={root}
      className={cls}
      style={style}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-disabled={disabled || undefined}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, count - 1)}
      aria-valuenow={Math.max(0, idx)}
      aria-valuetext={current?.label}
      data-disabled={disabled || undefined}
      onKeyDown={onKey}
    >
      {hideLabel ? null : (
        <span className="slider-head" aria-hidden="true">
          <span className="slider-label">{label}</span>
          <span className="slider-value">{current?.label}</span>
        </span>
      )}
      <div
        ref={track}
        className="step-slider-track"
        style={{ '--step-pct': `${stepSliderPercent(idx, count)}%` } as CSSProperties}
        aria-hidden="true"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <span className="step-slider-fill" />
        {steps.map((s, i) => (
          <span
            key={s.value}
            className="step-slider-dot"
            data-step={s.value}
            data-state={i < idx ? 'past' : i === idx ? 'current' : 'ahead'}
            title={s.label}
            style={{ left: `${stepSliderPercent(i, count)}%` }}
          />
        ))}
      </div>
      {showLabels ? (
        <div className="step-slider-labels" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.value} data-current={i === idx || undefined} style={{ left: `${stepSliderPercent(i, count)}%` }}>{s.label}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
