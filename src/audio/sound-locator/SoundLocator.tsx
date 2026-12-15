// SoundLocator and SoundLocatePopover are new in maia-ui (not in merope), on its VolumePopover and Badge @ snapshot/flow-engine
// (df1621e). Made 7 Dec 2026 for ozo's global transport: "what is making that noise?" in one click. A list of everything
// that is sounding: the source's name and kind, where it lives, a live level, and four actions (go to it, solo it, mute it,
// stop it on its own). The app owns what the rows are; this only draws them and reports presses.
//
// Levels are read about 20 times a second from `getLevel(id)` (0..1, linear), only while the list is open and the tab is
// visible, and written to a CSS variable on each row without re-rendering React.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { PanelPortal } from '../../components/PanelPortal';
import { transportMeter } from '../../components/TransportButton';
import { inside } from '../../inside';

export interface LocatorRow {
  id: string;
  name: string;
  /** What kind of thing it is: "radio station", "engine", "pop", "scene", "node", "demo loop", "folof feed". */
  kind: string;
  /** Where it lives: a page or pop name. */
  where?: string;
  muted?: boolean;
  soloed?: boolean;
  /** Rows that cannot be levelled (a media element) show a dash instead of a meter. */
  noMeter?: boolean;
}

export interface SoundLocatorProps {
  rows: readonly LocatorRow[];
  getLevel: (id: string) => number;
  onJump?: (id: string) => void;
  onSolo?: (id: string) => void;
  onMute?: (id: string) => void;
  onStop?: (id: string) => void;
  /** Shown when nothing is sounding. */
  empty?: ReactNode;
  /** Below the list (the buffer and load line, say). */
  footer?: ReactNode;
  label?: string;
}

/** "3 sounding" / "Nothing sounding". */
export const locateWords = (n: number): string => (n <= 0 ? 'Nothing sounding' : `${n} sounding`);

export function SoundLocator({ rows, getLevel, onJump, onSolo, onMute, onStop, empty = 'Nothing is making sound.', footer, label = 'Locate sound' }: SoundLocatorProps) {
  const root = useRef<HTMLUListElement>(null);
  const get = useRef(getLevel);
  get.current = getLevel;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let id = 0;
    const tick = () => {
      if (!document.hidden) {
        for (const li of Array.from(el.querySelectorAll<HTMLElement>('[data-row]'))) {
          let v = 0;
          try { v = transportMeter(get.current(li.dataset.row ?? '')); } catch { v = 0; }
          li.style.setProperty('--locate-level', v.toFixed(3));
        }
      }
      id = window.setTimeout(tick, 50);
    };
    tick();
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="sound-locator" role="group" aria-label={label}>
      {rows.length === 0 ? <p className="sound-locator-empty">{empty}</p> : (
        <ul ref={root} className="sound-locator-list">
          {rows.map((r) => (
            <li key={r.id} data-row={r.id} className={['sound-locator-row', r.muted && 'is-muted', r.soloed && 'is-soloed'].filter(Boolean).join(' ')}>
              <div className="sound-locator-who">
                <span className="sound-locator-name">{r.name}</span>
                <span className="sound-locator-kind">{r.kind}{r.where ? ` · ${r.where}` : ''}</span>
              </div>
              <span className="sound-locator-meter" aria-hidden="true">{r.noMeter ? <span className="sound-locator-dash">playing</span> : <span className="sound-locator-fill" />}</span>
              <div className="sound-locator-actions">
                {onJump ? <button type="button" aria-label={`Go to ${r.name}`} title="Go to it: opens its page or pop" onClick={() => onJump(r.id)}>Go</button> : null}
                {onSolo ? <button type="button" aria-label={`Solo ${r.name}`} aria-pressed={!!r.soloed} title="Solo: hear only this" onClick={() => onSolo(r.id)}>Solo</button> : null}
                {onMute ? <button type="button" aria-label={`Mute ${r.name}`} aria-pressed={!!r.muted} title="Mute this one" onClick={() => onMute(r.id)}>Mute</button> : null}
                {onStop ? <button type="button" aria-label={`Stop ${r.name}`} title="Stop it on its own" onClick={() => onStop(r.id)}>Stop</button> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      {footer ? <div className="sound-locator-footer">{footer}</div> : null}
    </div>
  );
}

export interface SoundLocatePopoverProps extends SoundLocatorProps {
  /** How many are sounding (the button's count). */
  count: number;
  /** Where the panel opens. Default 'down' (the control sits at the top of a rail). */
  direction?: 'up' | 'down';
  /** Fires as the panel opens, so the app can refresh its rows. */
  onOpen?: () => void;
  className?: string;
  /** Draw the panel into document.body beside the button (for a container that clips, like a rail). Default false. */
  portal?: boolean;
}

/** A small button (a search glass and the count) that opens the SoundLocator. Closes on Escape or a press outside. */
export function SoundLocatePopover({ count, direction = 'down', onOpen, className, portal = false, ...locator }: SoundLocatePopoverProps) {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (host.current && !inside(e, host.current, panel.current)) setOpen(false); };
    addEventListener('pointerdown', down, true);
    return () => removeEventListener('pointerdown', down, true);
  }, [open]);
  return (
    <span ref={host} className={['sound-locate', `opens-${direction}`, open ? 'is-open' : '', className].filter(Boolean).join(' ')}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); btn.current?.focus(); } }}>
      <button ref={btn} type="button" className="sound-locate-button" aria-expanded={open} aria-controls={id}
        aria-label={`Locate sound: ${locateWords(count)}`} title="Locate sound: what is making that noise?"
        onClick={() => { const next = !open; setOpen(next); if (next) onOpen?.(); }}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></svg>
        <span className="sound-locate-count">{count}</span>
      </button>
      {portal
        ? <PanelPortal open={open} anchor={btn} panelRef={panel} id={id} label="Locate sound" className="sound-locate-panel is-portal" width={360}><SoundLocator {...locator} /></PanelPortal>
        : <div id={id} className="sound-locate-panel" hidden={!open}>{open ? <SoundLocator {...locator} /> : null}</div>}
    </span>
  );
}
