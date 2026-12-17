// maia-ui Fader: a vertical console fader, built here (not in Merope); split out of Studio.tsx (15 Dec 2026, docs/PARADIGM.md). Style source
// merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).

import { clamp, useDrag, type DragValue } from '../../lib/drag';
import { isMenuPress, paramMenuHandlers } from '../param-menu/ParamMenu';

/** A vertical console fader. Drag the cap, or click the track. */
export function Fader(props: DragValue) {
  const { label, value, min, max, step = 0.01, display, onChange, disabled } = props;
  const t = (value - min) / (max - min || 1);
  const drag = useDrag({ ...props, axis: 'vertical' }, 120);
  const menu = paramMenuHandlers(props);
  return (
    <div className="fader" data-disabled={disabled || undefined}>
      <span className="fader-value">{display}</span>
      <div className="fader-track" role="slider" tabIndex={disabled ? -1 : 0} aria-orientation="vertical" aria-label={label}
        aria-disabled={disabled || undefined} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={display}
        {...drag}
        onContextMenu={menu.onContextMenu}
        onKeyDown={(e) => { if (!menu.menuKey(e)) drag.onKeyDown(e); }}
        onPointerDown={(e) => {
          if (disabled || isMenuPress(e)) return;
          const box = e.currentTarget.getBoundingClientRect();
          if (e.target === e.currentTarget && box.height > 0) {
            const raw = min + clamp(1 - (e.clientY - box.top) / box.height, 0, 1) * (max - min);
            const n = clamp(Number((Math.round((raw - min) / step) * step + min).toFixed(6)), min, max);
            if (n !== value) onChange(n);
          }
          drag.onPointerDown(e);
        }}>
        <span className="fader-fill" style={{ height: `${t * 100}%` }} />
        <span className="fader-cap" style={{ bottom: `${t * 100}%` }} />
      </div>
      <span className="fader-label">{label}</span>
    </div>
  );
}
