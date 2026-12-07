// New in maia-ui (not in merope @ snapshot/flow-engine), 7 Dec 2026. FoilControls: the tuning rows for holo foil (on or off,
// strength, hue shift, shimmer speed, lean toward the pointer, Reset), controlled by a FoilSettings object. Docs: docs/holo-foil.md.
import { useSyncExternalStore } from 'react';
import { PillButton } from './Buttons';
import { Slider, Toggle } from './Controls';
import { useReducedMotion } from './Effects';
import { DEFAULT_FOIL, sameFoil, type FoilSettings, type FoilStore } from './foilSettings';

export interface FoilControlsProps {
  value: FoilSettings;
  onChange: (patch: Partial<FoilSettings>) => void;
  onReset?: () => void;
  /** Where Reset goes back to (default DEFAULT_FOIL). */
  base?: FoilSettings;
  /** Only the on/off and strength rows (a card menu). */
  quick?: boolean;
  className?: string;
}

export function FoilControls({ value, onChange, onReset, base = DEFAULT_FOIL, quick = false, className }: FoilControlsProps) {
  const reduced = useReducedMotion();
  return (
    <div className={['foil-controls', className].filter(Boolean).join(' ')}>
      <Toggle label="Holo Foil" description="A rainbow foil that follows the pointer over a card" checked={value.enabled} onChange={(enabled) => onChange({ enabled })} />
      {value.enabled ? <>
        <Slider label="Strength" value={value.strength} min={0} max={1} step={0.05} display={`${Math.round(value.strength * 100)}%`} defaultValue={base.strength} onChange={(strength) => onChange({ strength })} />
        {quick ? null : <>
          <Slider label="Hue Shift" value={value.hue} min={0} max={360} step={5} display={`${value.hue}°`} defaultValue={base.hue} onChange={(hue) => onChange({ hue })} />
          <Slider label="Shimmer Speed" value={value.speed} min={0.25} max={2} step={0.05} display={`${value.speed.toFixed(2)}×`} defaultValue={base.speed} onChange={(speed) => onChange({ speed })} />
          <Toggle label="Lean Toward the Pointer" checked={value.lean} onChange={(lean) => onChange({ lean })} />
        </>}
        {reduced ? <p className="foil-controls-note">Reduce Motion is on: the foil holds still and the card does not lean.</p> : null}
      </> : null}
      {onReset ? <PillButton size="sm" onClick={onReset} disabled={sameFoil(value, base)}>Reset</PillButton> : null}
    </div>
  );
}

/** [settings, store]: a FoilStore's settings, live. */
export function useFoilSettings(store: FoilStore): FoilSettings {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
