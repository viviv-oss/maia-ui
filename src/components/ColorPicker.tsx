// ColorPicker is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { hexToHsv, hsvToHex, type Hsv } from '../color';
import { captureDrag } from '../lib/dragLock';

export interface ColorPickerProps {
  label: string;
  /** Six-digit #rrggbb colour. */
  value: string;
  onChange: (value: string) => void;
  /** Something at the end of the row, outside the button (a lock, say): small IconButtons line up with the swatch. */
  trailing?: ReactNode;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

function fromHex(value: string, previous: Hsv): Hsv {
  const next = hexToHsv(value);
  if (next.s === 0) next.h = previous.h;
  if (next.v === 0) next.s = previous.s;
  return next;
}

/** Compact controlled colour picker with a field, accessible sliders, and a hex input. */
export function ColorPicker({ label, value, onChange, trailing }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const [draft, setDraft] = useState(value);
  const lastEmitted = useRef(value.toLowerCase());
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const errorId = useId();

  useEffect(() => {
    if (value.toLowerCase() !== lastEmitted.current) setHsv(previous => fromHex(value, previous));
    lastEmitted.current = value.toLowerCase();
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  const apply = (next: Hsv) => {
    const hex = hsvToHex(next);
    setHsv(next);
    setDraft(hex);
    lastEmitted.current = hex;
    onChange(hex);
  };
  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    apply({ ...hsv, s: clamp((event.clientX - rect.left) / rect.width), v: clamp(1 - (event.clientY - rect.top) / rect.height) });
  };
  const valid = /^#?[0-9a-f]{6}$/i.test(draft);
  return (
    <div className="maia-color-picker" onKeyDown={event => {
      if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); button.current?.focus(); }
    }}>
      <div className="maia-color-row">
        <button ref={button} type="button" className="maia-color-trigger" aria-expanded={open} aria-controls={panelId} title={`${label} ${value.toUpperCase()}`} onClick={() => setOpen(o => !o)}>
          <span className="maia-color-swatch" style={{ backgroundColor: value }} aria-hidden="true" />
          <span className="maia-color-name">{label}</span>
          <span className="maia-color-value">{value.toUpperCase()}</span>
        </button>
        {trailing ? <span className="maia-color-trailing">{trailing}</span> : null}
      </div>
      {open && <div ref={panel} id={panelId} className="maia-color-panel">
        <div className="maia-color-field" aria-hidden="true"
          style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
          onPointerDown={event => { captureDrag(event); fromPointer(event); }}
          onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) fromPointer(event); }}
        >
          <span className="maia-color-marker" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} />
        </div>
        <label className="maia-color-slider">Hue
          <span className="focus-ring-box maia-color-input"><input type="range" min="0" max="359" step="1" value={Math.round(hsv.h) % 360}
            aria-label={`${label} hue`} className="maia-color-hue"
            onChange={event => apply({ ...hsv, h: Number(event.currentTarget.value) })} /></span>
        </label>
        <label className="maia-color-slider">Saturation <span>{Math.round(hsv.s * 100)}%</span>
          <span className="focus-ring-box maia-color-input"><input type="range" min="0" max="100" step="1" value={Math.round(hsv.s * 100)}
            aria-label={`${label} saturation`} onChange={event => apply({ ...hsv, s: Number(event.currentTarget.value) / 100 })} /></span>
        </label>
        <label className="maia-color-slider">Brightness <span>{Math.round(hsv.v * 100)}%</span>
          <span className="focus-ring-box maia-color-input"><input type="range" min="0" max="100" step="1" value={Math.round(hsv.v * 100)}
            aria-label={`${label} brightness`} onChange={event => apply({ ...hsv, v: Number(event.currentTarget.value) / 100 })} /></span>
        </label>
        <label className="maia-color-hex">Hex
          <span className="focus-ring-box maia-color-input"><input type="text" value={draft} aria-label={`${label} hex`} spellCheck={false} autoComplete="off"
            aria-invalid={!valid} aria-describedby={!valid ? errorId : undefined} onChange={event => {
              const text = event.currentTarget.value;
              setDraft(text);
              if (/^#?[0-9a-f]{6}$/i.test(text)) {
                const hex = `#${text.replace(/^#/, '').toLowerCase()}`;
                apply(fromHex(hex, hsv));
              }
            }} /></span>
        </label>
        {!valid && <span id={errorId} className="maia-color-error" role="status">Enter six hex digits.</span>}
      </div>}
    </div>
  );
}
