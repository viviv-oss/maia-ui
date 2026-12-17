// New in maia-ui (not in merope @ snapshot/flow-engine), 7 Dec 2026. CodeField: a short numeric code (a PIN, a guest code) typed into one
// masked box. Digits only (anything else typed or pasted is dropped), capped at `length`, shown as dots until Show is pressed, never
// auto-filled or spell-checked. Controlled. Docs: docs/code-field.md.
import { useId, useState } from 'react';
import { PillButton } from './Buttons';

/** Keeps digits only, at most `length` of them. */
export const cleanCode = (raw: string, length = 4) => raw.replace(/\D/g, '').slice(0, Math.max(1, length));

export interface CodeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** How many digits (default 4). */
  length?: number;
  /** Starts unmasked (default false). */
  revealed?: boolean;
  /** Pressing Return with a full code. */
  onSubmit?: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function CodeField({ label, value, onChange, length = 4, revealed = false, onSubmit, disabled, className }: CodeFieldProps) {
  const [shown, setShown] = useState(revealed);
  const id = useId();
  const full = value.length === length;
  return (
    <div className={['code-field', className].filter(Boolean).join(' ')}>
      <label className="code-field-label" htmlFor={id}>{label}</label>
      <div className="code-field-row">
        <span className="focus-ring-box code-field-box"><input
          id={id}
          className="code-field-input"
          type={shown ? 'text' : 'password'}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={length}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          value={value}
          size={length + 1}
          aria-describedby={`${id}-hint`}
          onChange={(e) => onChange(cleanCode(e.target.value, length))}
          onKeyDown={(e) => { if (e.key === 'Enter' && full && onSubmit) onSubmit(value); }}
        /></span>
        <PillButton size="sm" pressed={shown} onClick={() => setShown(!shown)} disabled={disabled} aria-label={shown ? `Hide the ${label}` : `Show the ${label}`}>{shown ? 'Hide' : 'Show'}</PillButton>
      </div>
      <span id={`${id}-hint`} className="code-field-hint">{full ? `${length} digits` : `${value.length} of ${length} digits`}</span>
    </div>
  );
}
