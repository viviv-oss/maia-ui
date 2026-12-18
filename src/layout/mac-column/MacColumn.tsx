// MacColumn is new in maia-ui (not in merope), 18 Dec 2026, in the style of SidePanel and FormRow @ snapshot/flow-engine
// (df1621e). A left inspector column for 3D editing: Size, General and an Elements list, filled with the options for
// the thing being added. ColumnSlider is the compact slider; ControlHandle is the axis drag for X, Y or Z.
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Collapsible } from '../../components/Extras';
import { Segmented, Toggle } from '../../components/Controls';
import { captureDrag } from '../../lib/dragLock';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const snap = (v: number, step: number, min: number) => {
  const s = step > 0 ? step : 1;
  return Number((Math.round((v - min) / s) * s + min).toFixed(6));
};

/** Snap a column value into range. Pure. */
export function columnSnap(value: number, min: number, max: number, step: number): number {
  return clamp(snap(value, step, min), min, max);
}

/** The value a column key moves to, or null. Pure. */
export function columnKey(key: string, shift: boolean, value: number, min: number, max: number, step: number): number | null {
  const big = Math.max(step, (max - min) / 10);
  switch (key) {
    case 'ArrowUp': case 'ArrowRight': return columnSnap(value + (shift ? big : step), min, max, step);
    case 'ArrowDown': case 'ArrowLeft': return columnSnap(value - (shift ? big : step), min, max, step);
    case 'PageUp': return columnSnap(value + big, min, max, step);
    case 'PageDown': return columnSnap(value - big, min, max, step);
    case 'Home': return min;
    case 'End': return max;
    default: return null;
  }
}

export interface ColumnSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  display?: string;
  defaultValue?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** A compact inspector slider: name and value on one row, a track with a round handle under it. */
export function ColumnSlider({ label, value, min, max, step = 1, unit, display, defaultValue, disabled, onChange }: ColumnSliderProps) {
  const shown = display ?? `${value}${unit ? ` ${unit}` : ''}`;
  const set = (v: number) => onChange(columnSnap(v, min, max, step));
  return (
    <label className="column-slider" data-disabled={disabled || undefined}>
      <span className="column-slider-head">
        <span className="column-slider-label">{label}</span>
        <span className="column-slider-value">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={shown}
        onChange={(e) => set(Number(e.target.value))}
        onDoubleClick={() => { if (defaultValue != null) set(defaultValue); }}
      />
    </label>
  );
}

export interface ControlHandleProps {
  label: string;
  axis: 'x' | 'y' | 'z';
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** An axis handle: drag sideways (X, Z) or up (Y) to change one 3D size. Keys step; Home and End go to the ends. */
export function ControlHandle({ label, axis, value, min, max, step = 1, unit, disabled, onChange }: ControlHandleProps) {
  const drag = useRef<{ at: number; v: number } | null>(null);
  const shown = `${value}${unit ? ` ${unit}` : ''}`;
  const vertical = axis === 'y';
  const set = (v: number) => onChange(columnSnap(v, min, max, step));
  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    captureDrag(e);
    drag.current = { at: vertical ? e.clientY : e.clientX, v: value };
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const pos = vertical ? e.clientY : e.clientX;
    const span = (max - min) || 1;
    const px = 120;
    const delta = ((vertical ? d.at - pos : pos - d.at) / px) * span * (e.shiftKey ? 0.1 : 1);
    set(d.v + delta);
  };
  const onUp = () => { drag.current = null; };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next = columnKey(e.key, e.shiftKey, value, min, max, step);
    if (next == null) return;
    e.preventDefault();
    set(next);
  };
  return (
    <button
      type="button"
      className="control-handle"
      data-axis={axis}
      disabled={disabled}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={shown}
      role="slider"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onKeyDown={onKey}
    >
      <span className="control-handle-axis" aria-hidden="true">{axis.toUpperCase()}</span>
      <span className="control-handle-grip" aria-hidden="true" />
      <span className="control-handle-value">{shown}</span>
    </button>
  );
}

export type MacColumnField =
  | { kind: 'slider'; id: string; label: string; value: number; min: number; max: number; step?: number; unit?: string; defaultValue?: number }
  | { kind: 'handle'; id: string; label: string; axis: 'x' | 'y' | 'z'; value: number; min: number; max: number; step?: number; unit?: string }
  | { kind: 'toggle'; id: string; label: string; checked: boolean; description?: string }
  | { kind: 'choice'; id: string; label: string; value: string; options: readonly { value: string; label: string }[] }
  | { kind: 'readout'; id: string; label: string; value: string };

export interface MacColumnSection {
  id: string;
  title: string;
  fields: readonly MacColumnField[];
}

export interface MacColumnItem {
  id: string;
  label: string;
  icon?: ReactNode;
}

export interface MacColumnProps {
  /** Names the column for screen readers. */
  label: string;
  /** The thing being added or edited ("Bin"). */
  title: string;
  /** A quiet line under the title (the grid unit, say). */
  meta?: string;
  sections: readonly MacColumnSection[];
  items?: readonly MacColumnItem[];
  selectedItem?: string;
  onFieldChange?: (id: string, value: number | string | boolean) => void;
  onSelectItem?: (id: string) => void;
  className?: string;
}

function Field({ field, onFieldChange }: { field: MacColumnField; onFieldChange?: MacColumnProps['onFieldChange'] }) {
  if (field.kind === 'slider') {
    return <ColumnSlider label={field.label} value={field.value} min={field.min} max={field.max} step={field.step} unit={field.unit} defaultValue={field.defaultValue} onChange={(v) => onFieldChange?.(field.id, v)} />;
  }
  if (field.kind === 'handle') {
    return <ControlHandle label={field.label} axis={field.axis} value={field.value} min={field.min} max={field.max} step={field.step} unit={field.unit} onChange={(v) => onFieldChange?.(field.id, v)} />;
  }
  if (field.kind === 'toggle') {
    return <Toggle label={field.label} description={field.description} checked={field.checked} onChange={(v) => onFieldChange?.(field.id, v)} />;
  }
  if (field.kind === 'choice') {
    return <Segmented label={field.label} value={field.value} options={field.options} onChange={(v) => onFieldChange?.(field.id, v)} showLabel wide />;
  }
  return (
    <div className="mac-column-readout">
      <span>{field.label}</span>
      <span>{field.value}</span>
    </div>
  );
}

/** The left inspector column: options for the current subject, then the elements already in the scene. */
export function MacColumn({ label, title, meta, sections, items, selectedItem, onFieldChange, onSelectItem, className }: MacColumnProps) {
  return (
    <aside className={['mac-column', className].filter(Boolean).join(' ')} aria-label={label}>
      <header className="mac-column-head">
        <h2 className="mac-column-title">{title}</h2>
        {meta ? <p className="mac-column-meta">{meta}</p> : null}
      </header>
      {sections.map((section) => (
        <Collapsible key={section.id} title={section.title} defaultOpen>
          <div className="mac-column-fields">
            {section.fields.map((field) => <Field key={field.id} field={field} onFieldChange={onFieldChange} />)}
          </div>
        </Collapsible>
      ))}
      {items && items.length > 0 ? (
        <Collapsible title="Elements" defaultOpen meta={String(items.length)}>
          <ul className="mac-column-items">
            {items.map((item) => (
              <li key={item.id}>
                <button type="button" className="mac-column-item" aria-pressed={selectedItem === item.id} onClick={() => onSelectItem?.(item.id)}>
                  {item.icon ? <span className="mac-column-item-icon" aria-hidden="true">{item.icon}</span> : null}
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </Collapsible>
      ) : null}
    </aside>
  );
}
