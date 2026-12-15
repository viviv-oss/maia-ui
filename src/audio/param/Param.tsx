// maia-ui Param and ControlGrid: one parameter as a slider or a knob, and the grid that switches them, built here (not in Merope); split out of Studio.tsx (15 Dec 2026, docs/PARADIGM.md). Style source
// merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).

import { createContext, useContext, useState, type ReactNode } from 'react';
import { Segmented, Slider } from '../../components/Controls';
import { type DragAxis, trimNum } from '../../lib/drag';
import { Knob, type KnobLayout, type KnobLook } from '../knob/Knob';

export type ParamDisplay = 'slider' | 'dial';

const DisplayDefault = createContext<ParamDisplay>('slider');
const GridDisplay = createContext<ParamDisplay | null>(null);

/** App-wide default for how Params draw (a grid's remembered choice still wins). */
export function ParamDisplayProvider({ value, children }: { value: ParamDisplay; children: ReactNode }) {
  return <DisplayDefault.Provider value={value}>{children}</DisplayDefault.Provider>;
}

const storeKey = (k: string) => `maia-ui.param-display.${k}`;
const readStored = (k?: string): ParamDisplay | null => {
  if (!k || typeof localStorage === 'undefined') return null;
  try {
    const v = localStorage.getItem(storeKey(k));
    return v === 'slider' || v === 'dial' ? v : null;
  } catch {
    return null;
  }
};

export interface ControlGridProps {
  /** Columns in slider mode (1 for a single stacked column), or 'auto' for as many as fit at minColumn wide. Dial mode always packs as many as fit. */
  columns?: 1 | 2 | 3 | 4 | 'auto';
  /** Narrowest slider column with columns='auto', in px. */
  minColumn?: number;
  /** Heading shown beside the Sliders / Dials toggle. */
  title?: string;
  /** Controlled display; leave out to let the grid keep its own (remembered under storageKey). */
  display?: ParamDisplay;
  onDisplay?: (display: ParamDisplay) => void;
  /** Remembers this grid's choice in localStorage. */
  storageKey?: string;
  /** Show the Sliders / Dials toggle. Defaults to true when there is a title, a storageKey or onDisplay. */
  toggle?: boolean;
  children: ReactNode;
}

/** A grid of compact controls and groups. Params inside draw as sliders or dials; the header toggle switches them all. */
export function ControlGrid({ columns = 3, minColumn = 200, title, display, onDisplay, storageKey, toggle, children }: ControlGridProps) {
  const fallback = useContext(DisplayDefault);
  const [own, setOwn] = useState<ParamDisplay | null>(() => readStored(storageKey));
  const mode = display ?? own ?? fallback;
  const set = (d: ParamDisplay) => {
    setOwn(d);
    if (storageKey) {
      try { localStorage.setItem(storeKey(storageKey), d); } catch { /* storage off */ }
    }
    onDisplay?.(d);
  };
  const showToggle = toggle ?? Boolean(title || storageKey || onDisplay);
  return (
    <GridDisplay.Provider value={mode}>
      {showToggle || title ? (
        <div className="control-grid-head">
          {title ? <span className="pane-group-title">{title}</span> : <span />}
          {showToggle ? (
            <Segmented label={title ? `${title}: control style` : 'Control style'} value={mode} onChange={set}
              options={[{ value: 'slider', label: 'Sliders' }, { value: 'dial', label: 'Dials' }]} />
          ) : null}
        </div>
      ) : null}
      <div className="control-grid" data-display={mode}
        style={mode === 'dial' ? undefined : { gridTemplateColumns: columns === 'auto' ? `repeat(auto-fill, minmax(min(${minColumn}px, 100%), 1fr))` : `repeat(${columns}, minmax(0, 1fr))` }}>
        {children}
      </div>
    </GridDisplay.Provider>
  );
}

export interface ParamProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Double-click resets to this. */
  defaultValue?: number;
  /** Appended to the number, e.g. "Hz" or "%". */
  unit?: string;
  /** Full control over the shown value (wins over unit). */
  format?: (v: number) => string;
  onChange: (v: number) => void;
  /** Force a look; otherwise the surrounding ControlGrid (or the app default) decides. */
  variant?: ParamDisplay;
  /** Dial only: which drags turn it (default both). */
  axis?: DragAxis;
  /** Effect layer (needs an EffectsProvider). Default true. */
  effects?: boolean;
  disabled?: boolean;
  /** Dial only: a press without a drag (Return and Space too), e.g. to go to the next option. */
  onClick?: () => void;
  /** Dial only: 'stacked' (name and value under the knob, the default) or 'beside' (name and value to its right). */
  layout?: KnobLayout;
  /** Dial only: 'line' (the small hairline knob, the default) or 'hardware' (the raised Dial with its glowing arc). */
  look?: KnobLook;
}

/** One parameter, drawn as a Slider or a Knob with identical props, keys and screen-reader output. */
export function Param({ variant, format, unit, axis, effects, onClick, layout, look, ...rest }: ParamProps) {
  const grid = useContext(GridDisplay);
  const fallback = useContext(DisplayDefault);
  const mode = variant ?? grid ?? fallback;
  const display = format ? format(rest.value) : `${trimNum(rest.value, rest.step)}${unit ? ` ${unit}` : ''}`;
  return mode === 'dial'
    ? <Knob {...rest} axis={axis} effects={effects} display={display} onClick={onClick} layout={layout} look={look} />
    : <Slider {...rest} effects={effects} display={display} />;
}
