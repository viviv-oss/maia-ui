// PropFields is new in maia-ui (not in merope), on merope's form controls @ snapshot/flow-engine (df1621e).
// Made 15 Dec 2026 for the gallery's Playground: a list of settings described as data, drawn
// with maia-ui's own controls. A number is a hardware Slider (or a Dial-look Param), a choice a Select or Segmented, a
// yes/no a Toggle, a colour a ColorPicker, words a TextField. Any app with a spec of its settings (holo-arsenal's
// ParamSpec, a component's props, a brand's tokens) gets an editing panel from it without hand-rolling one.
import type { ReactNode } from 'react';
import { ColorPicker } from './ColorPicker';
import { Segmented, Select, Slider, TextField, Toggle } from './Controls';
import { Param } from './Studio';

interface Base { id: string; label: string; /** A line under the field. */ hint?: string }
export interface NumberSpec extends Base { kind: 'number'; min: number; max: number; step?: number; unit?: string; default?: number;
  /** 'slider' (default, the hardware look) or 'dial' (a Dial-look knob, name beside). */
  control?: 'slider' | 'dial' }
export interface ChoiceSpec extends Base { kind: 'choice'; options: readonly { value: string; label: string }[]; default?: string;
  /** 'select' (default) or 'segmented' (for two to four short choices). */
  control?: 'select' | 'segmented' }
export interface BoolSpec extends Base { kind: 'bool'; default?: boolean }
export interface ColorSpec extends Base { kind: 'color'; default?: string }
export interface TextSpec extends Base { kind: 'text'; default?: string; placeholder?: string }
export type FieldSpec = NumberSpec | ChoiceSpec | BoolSpec | ColorSpec | TextSpec;
export type FieldValue = number | string | boolean;
export type FieldValues = Record<string, FieldValue>;

/** Each field's default (the first choice, false, 0 or '' when a spec gives none). */
export function fieldDefaults(fields: readonly FieldSpec[]): FieldValues {
  const out: FieldValues = {};
  for (const f of fields) {
    out[f.id] = f.kind === 'number' ? f.default ?? f.min
      : f.kind === 'choice' ? f.default ?? f.options[0]?.value ?? ''
      : f.kind === 'bool' ? f.default ?? false
      : f.default ?? '';
  }
  return out;
}

const trim = (v: number, step = 0.01) => Number(v.toFixed(Math.min(4, Math.max(0, Math.ceil(-Math.log10(step) - 1e-9))))).toString();

/** One field, drawn with the control its kind calls for. */
export function PropField({ field, value, onChange }: { field: FieldSpec; value: FieldValue | undefined; onChange: (v: FieldValue) => void }) {
  const f = field;
  if (f.kind === 'number') {
    const n = typeof value === 'number' ? value : Number(value ?? f.default ?? f.min);
    return f.control === 'dial'
      ? <Param label={f.label} value={n} min={f.min} max={f.max} step={f.step} unit={f.unit} defaultValue={f.default} onChange={onChange} variant="dial" look="hardware" layout="beside" />
      : <Slider look="hardware" label={f.label} value={n} min={f.min} max={f.max} step={f.step ?? 0.01} defaultValue={f.default}
          display={`${trim(n, f.step)}${f.unit ? ` ${f.unit}` : ''}`} onChange={onChange} />;
  }
  if (f.kind === 'choice') {
    const s = String(value ?? f.default ?? f.options[0]?.value ?? '');
    return f.control === 'segmented'
      ? <Segmented label={f.label} value={s} options={f.options} onChange={onChange} showLabel wide />
      : <Select label={f.label} value={s} options={f.options} onChange={onChange} layout="stack" wide />;
  }
  if (f.kind === 'bool') return <Toggle label={f.label} checked={Boolean(value)} onChange={onChange} />;
  if (f.kind === 'color') return <ColorPicker label={f.label} value={String(value ?? f.default ?? '#ffffff')} onChange={onChange} />;
  return <TextField label={f.label} labelStyle="control" value={String(value ?? '')} placeholder={f.placeholder} onChange={onChange} />;
}

export interface PropFieldsProps {
  fields: readonly FieldSpec[];
  values: FieldValues;
  onChange: (id: string, value: FieldValue) => void;
  /** Something at the end of each row, given its field (a lock, a reset). */
  trailing?: (field: FieldSpec) => ReactNode;
  className?: string;
}

/** The fields in a column, each a maia-ui control, `data-kind` on each row for styling. */
export function PropFields({ fields, values, onChange, trailing, className }: PropFieldsProps) {
  return (
    <div className={['prop-fields', className].filter(Boolean).join(' ')}>
      {fields.map((f) => (
        <div key={f.id} className="prop-field" data-kind={f.kind}>
          <div className="prop-field-control"><PropField field={f} value={values[f.id]} onChange={(v) => onChange(f.id, v)} /></div>
          {trailing ? <span className="prop-field-trailing">{trailing(f)}</span> : null}
          {f.hint ? <p className="prop-field-hint">{f.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}
