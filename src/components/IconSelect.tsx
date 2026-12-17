// IconSelect is new in maia-ui (not in merope), on the field and hairline tokens of merope @ snapshot/flow-engine (df1621e): a drop-down whose options carry an icon, a name and a one-line kind. The trigger shows
// the chosen one in full (icon, name, kind); the list is searchable (type to filter) and keyboard driven (Up and Down,
// Home and End, Return to pick, Escape to close). An optional `preview` draws something bigger for the chosen option
// (a larger icon and the longer description). Not a native select, so the icons can be seen; for plain text options use Select.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronUpIcon } from './Icons';
import { inside } from '../inside';

export interface IconOption {
  value: string;
  label: string;
  /** One line under or beside the label: what it is ("Subtractive synth"). */
  kind?: string;
  /** The icon (any node; sized by the app). */
  icon?: ReactNode;
  /** Longer text for the preview. */
  description?: string;
  disabled?: boolean;
}

export interface IconSelectProps {
  label: string;
  value: string;
  options: readonly IconOption[];
  onChange: (value: string) => void;
  /** A small preview of the option the list is on (the one under the pointer or the arrow keys), drawn at the foot of the open list. */
  preview?: (option: IconOption) => ReactNode;
  placeholder?: string;
  /** Same layouts as Select. */
  layout?: 'row' | 'stack';
  disabled?: boolean;
  emptyText?: string;
}

/** Options whose label, kind or value contain the query: starts-with first. Pure; tested. */
export function filterIconOptions(options: readonly IconOption[], query: string): IconOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...options];
  const starts: IconOption[] = [];
  const has: IconOption[] = [];
  for (const o of options) {
    if (o.label.toLowerCase().startsWith(q)) starts.push(o);
    else if (o.label.toLowerCase().includes(q) || (o.kind ?? '').toLowerCase().includes(q) || o.value.toLowerCase().includes(q)) has.push(o);
  }
  return [...starts, ...has];
}

export function IconSelect({ label, value, options, onChange, preview, placeholder = 'Choose…', layout = 'stack', disabled, emptyText = 'Nothing matches' }: IconSelectProps) {
  const id = useId();
  const chosen = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const hits = useMemo(() => filterIconOptions(options, query), [options, query]);

  const openList = () => {
    if (disabled) return;
    setQuery('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (refocus: boolean) => { setOpen(false); if (refocus) trigger.current?.focus(); };
  const pick = (o: IconOption | undefined) => {
    if (!o || o.disabled) return;
    close(true);
    if (o.value !== value) onChange(o.value);
  };
  useEffect(() => { if (open) search.current?.focus(); }, [open]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' }); }, [active, open]);
  // A click or tap outside closes the list.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!inside(e, root.current)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = hits.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (n) setActive((a) => (a + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (n) setActive((a) => (a - 1 + n) % n); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(Math.max(0, n - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hits[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') setOpen(false);
  };
  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList(); }
  };

  return (
    <div ref={root} className={`icon-select ${layout}`} data-open={open || undefined}>
      <span className="icon-select-label" id={`${id}-label`}>{label}</span>
      <div className="icon-select-row">
        <button ref={trigger} type="button" className="icon-select-trigger" disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`} onClick={() => (open ? close(false) : openList())} onKeyDown={onTriggerKey}>
          <span className="icon-select-icon" aria-hidden="true">{chosen?.icon}</span>
          <span className="icon-select-text" id={`${id}-value`}>
            <span className="icon-select-name">{chosen?.label ?? placeholder}</span>
            {chosen?.kind ? <span className="icon-select-kind">{chosen.kind}</span> : null}
          </span>
          <span className="icon-select-chevron" aria-hidden="true"><ChevronUpIcon size={12} /></span>
        </button>
      </div>
      {open && (
        <div className="icon-select-pop">
          <span className="focus-ring-box icon-select-search-box"><input ref={search} type="text" role="combobox" className="icon-select-search" autoComplete="off" spellCheck={false}
            placeholder="Search" aria-label={`Search ${label}`} aria-expanded={true} aria-controls={`${id}-list`} aria-autocomplete="list"
            aria-activedescendant={hits[active] ? `${id}-opt-${active}` : undefined}
            value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={onSearchKey} /></span>
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="icon-select-list">
            {hits.length === 0 ? <li className="icon-select-empty" role="presentation">{emptyText}</li> : null}
            {hits.map((o, i) => (
              <li key={o.value} id={`${id}-opt-${i}`} data-index={i} role="option" aria-selected={o.value === value} aria-disabled={o.disabled || undefined}
                data-active={i === active || undefined} className="icon-select-option"
                onPointerDown={(e) => e.preventDefault()} onPointerMove={() => setActive(i)} onClick={() => pick(o)}>
                <span className="icon-select-icon" aria-hidden="true">{o.icon}</span>
                <span className="icon-select-text">
                  <span className="icon-select-name">{o.label}</span>
                  {o.kind ? <span className="icon-select-kind">{o.kind}</span> : null}
                </span>
              </li>
            ))}
          </ul>
          {preview && hits[active] ? <div className="icon-select-preview" aria-hidden="true">{preview(hits[active]!)}</div> : null}
        </div>
      )}
    </div>
  );
}
