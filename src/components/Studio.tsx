// maia-ui studio components built here (not in Merope), style source merope src/styles/prefs.css @ snapshot/flow-engine
// (df1621e): settings shell (category rail + pane), knob, fader, control grid (sliders or dials), Param, column list,
// block queue, now bar.

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface Category { id: string; label: string; group?: string; hint?: string }

export interface SettingsShellProps {
  title: string;
  categories: readonly Category[];
  active: string;
  onActive: (id: string) => void;
  onClose: () => void;
  children: ReactNode;
  /** `large` takes most of the window, for a panel that is the app's main place for settings. Default `regular`. */
  size?: 'regular' | 'large';
  /** `sprout` grows out of the middle of the window. Default `rise`. Reduce motion turns both off. */
  entrance?: 'rise' | 'sprout';
  /** The window goes faint while a slider or dial in it is dragged, so what it changes can be seen behind it. */
  seeThrough?: boolean;
  closeLabel?: string;
  /** For the window itself, e.g. for a button's aria-controls. */
  id?: string;
  /** Shown in the pane's header, before the close button. */
  actions?: ReactNode;
  className?: string;
}

const REACHABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A settings view over a dimmed backdrop: a rail of categories grouped by type, and the active category's pane. Arrows
 *  move the rail, Esc closes. Tab stays inside, and focus goes back to where it was. On a phone the rail is a block of
 *  buttons above the pane, so every category shows. */
export function SettingsShell({ title, categories, active, onActive, onClose, children, size = 'regular', entrance = 'rise', seeThrough = false, closeLabel = 'Close settings', id, actions, className }: SettingsShellProps) {
  const rail = useRef<HTMLDivElement>(null), shell = useRef<HTMLElement>(null), body = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const downOnBackdrop = useRef(false);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); close.current(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    rail.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    return () => { if (before && document.contains(before)) before.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [active]);
  const onTab = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab') return;
    const items = [...shell.current!.querySelectorAll<HTMLElement>(REACHABLE)].filter((x) => x.tabIndex >= 0 && x.offsetParent !== null);
    const first = items[0], last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = categories.findIndex((c) => c.id === active);
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = categories[(i + d + categories.length) % categories.length];
    onActive(next.id);
    rail.current?.querySelector<HTMLButtonElement>(`[data-id="${next.id}"]`)?.focus();
  };
  let lastGroup: string | undefined;
  const current = categories.find((c) => c.id === active);
  return (
    <div className={['settings-backdrop', className].filter(Boolean).join(' ')} data-size={size} data-entrance={entrance} data-see-through={seeThrough || undefined}
      // Closes on a whole tap on the backdrop (down and up), not on the press: closing on pointerdown let the click
      // land on what was under it, so tapping the button that opened the panel opened it again (16 Dec 2026).
      onPointerDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (downOnBackdrop.current && e.target === e.currentTarget) onClose(); downOnBackdrop.current = false; }}>
      <section className="settings-shell" role="dialog" aria-modal="true" aria-label={title} id={id} ref={shell} onKeyDown={onTab}>
        {/* Phones: close sits in the panel's top-right corner, beside the tab grid, where people look for it and without
            scrolling (studio.css shows it at 720px and under, and hides the pane header's). */}
        <button type="button" className="icon-button settings-corner-close" aria-label={closeLabel} onClick={onClose}><CloseIcon size={16} /></button>
        <div className="settings-rail" role="tablist" aria-orientation="vertical" aria-label={title} ref={rail} onKeyDown={onRailKey}>
          <div className="settings-title">{title}</div>
          {categories.map((c) => {
            const head = c.group && c.group !== lastGroup ? <div className="settings-group" key={`g-${c.group}`}>{c.group}</div> : null;
            lastGroup = c.group;
            return [
              head,
              <button key={c.id} data-id={c.id} type="button" role="tab" className="settings-tab" aria-selected={c.id === active}
                tabIndex={c.id === active ? 0 : -1} onClick={() => onActive(c.id)}>
                {c.label}
              </button>,
            ];
          })}
        </div>
        <div className="settings-pane" role="tabpanel" aria-label={current?.label}>
          <header className="settings-pane-head">
            <div>
              <h2>{current?.label}</h2>
              {current?.hint ? <p>{current.hint}</p> : null}
            </div>
            <div className="settings-pane-actions">
              {actions}
              <button type="button" className="icon-button settings-close" aria-label={closeLabel} onClick={onClose}><CloseIcon size={14} /></button>
            </div>
          </header>
          <div className="settings-pane-body" ref={body}>{children}</div>
        </div>
      </section>
    </div>
  );
}

/** A small titled group inside a pane. `span` lets it take 2 or 3 grid columns. */
export function PaneGroup({ title, span = 1, children }: { title?: string; span?: 1 | 2 | 3; children: ReactNode }) {
  return (
    <div className="pane-group" style={{ gridColumn: `span ${span}` }}>
      {title ? <div className="pane-group-title">{title}</div> : null}
      {children}
    </div>
  );
}
// Split out (15 Dec 2026, docs/PARADIGM.md): Param and ControlGrid, Knob and Fader are in src/audio, the Dial in
// src/inputs, the drag they share in src/lib/drag.ts. Re-exported here so imports of this file keep working.
export * from '../audio/param/Param';
export * from '../audio/knob/Knob';
export * from '../audio/fader/Fader';
export * from '../inputs/dial/Dial';
export { type DragAxis } from '../lib/drag';

export interface ColumnItem { id: string; label: string; meta?: string }

/** One Finder-like column: a list with a chevron on the selected row; the next column or detail sits to its right. */
export function ColumnList({ label, items, value, onChange }: { label: string; items: readonly ColumnItem[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="column-list" role="listbox" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" role="option" aria-selected={it.id === value} className="column-item" onClick={() => onChange(it.id)}>
          <span>{it.label}</span>
          {it.meta ? <span className="column-meta">{it.meta}</span> : null}
          <span className="column-chevron" aria-hidden="true">›</span>
        </button>
      ))}
    </div>
  );
}

export interface QueueBlock { id: string; label: string; minutes: number; active?: boolean; progress?: number; tint?: string }

/** A calm row of timed blocks, widths by duration; the active one fills as it plays. */
export function BlockQueue({ blocks, onMove, onRemove, onSelect }: {
  blocks: readonly QueueBlock[];
  onMove?: (index: number, to: number) => void;
  onRemove?: (index: number) => void;
  onSelect?: (index: number) => void;
}) {
  return (
    <ol className="block-queue">
      {blocks.map((b, i) => (
        <li key={b.id} className="queue-block" data-active={b.active || undefined} style={{ flexGrow: Math.max(1, b.minutes) }}>
          <span className="queue-fill" style={{ width: `${(b.active ? b.progress ?? 0 : 0) * 100}%`, background: b.tint }} />
          <button type="button" className="queue-main" onClick={() => onSelect?.(i)} title={`${b.label} · ${b.minutes} min`}>
            <span className="queue-label">{b.label}</span>
            <span className="queue-meta">{b.minutes}m</span>
          </button>
          {onMove || onRemove ? (
            <span className="queue-tools">
              {onMove ? <button type="button" aria-label={`Move ${b.label} earlier`} disabled={i === 0} onClick={() => onMove(i, i - 1)}>‹</button> : null}
              {onMove ? <button type="button" aria-label={`Move ${b.label} later`} disabled={i === blocks.length - 1} onClick={() => onMove(i, i + 1)}>›</button> : null}
              {onRemove ? <button type="button" aria-label={`Remove ${b.label}`} onClick={() => onRemove(i)}>×</button> : null}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** The always-visible compact bar: a glass strip holding a few controls and quiet text. */
export function NowBar({ children, progress }: { children: ReactNode; progress?: number }) {
  return (
    <div className="now-bar" role="region" aria-label="Now playing">
      {children}
      {progress !== undefined ? <span className="now-bar-progress" style={{ width: `${clamp(progress, 0, 1) * 100}%` }} /> : null}
    </div>
  );
}

/** A multi-line mono text field (JSON, notes), styled like TextField. */
export function TextArea({ label, value, onChange, rows = 6, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <label className="text-field text-area">
      <span>{label}</span>
      <span className="focus-ring-box text-field-box"><textarea rows={rows} value={value} placeholder={placeholder} spellCheck={false} onChange={(e) => onChange(e.target.value)} /></span>
    </label>
  );
}
