// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// Commands and panels: Kbd (a chord as keycaps), ShortcutRecorder (press the new keys), CommandPalette (search and
// run), ContextMenu (sections at the pointer, with a find field), DockPanel (left, right, bottom, a corner or floating;
// a tab, open or full). Brand-neutral: they take plain data and callbacks and know nothing of the app's commands.
import {
  useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { chordFromEvent, chordParts, isMacLike } from '../keys';
import { CheckIcon, ChevronUpIcon, CloseIcon, DockSideIcon, ExpandIcon, RestoreIcon } from './Icons';
import { Tooltip } from './Overlays';
import { captureDrag } from '../lib/dragLock';

/** Where a point-anchored menu of height `h` (and width `w`) sits: prefer below the point, flip above when needed,
 *  clamp into the viewport, and return a maxHeight so a tall list scrolls instead of flying off-screen. Pure (tested). */
export function placeMenuPoint(
  at: { x: number; y: number },
  w: number, h: number, vw: number, vh: number, margin = 8, preferBelowMin = 160,
): { left: number; top: number; maxHeight: number; side: 'below' | 'above' } {
  const roomBelow = Math.max(0, vh - at.y - margin);
  const roomAbove = Math.max(0, at.y - margin);
  const preferBelow = roomBelow >= preferBelowMin || roomBelow >= roomAbove;
  const side: 'below' | 'above' = preferBelow ? 'below' : 'above';
  const maxHeight = Math.max(120, side === 'below' ? roomBelow : roomAbove);
  const usedH = Math.min(h > 0 ? h : maxHeight, maxHeight);
  const top = side === 'below'
    ? Math.min(at.y, vh - margin - usedH)
    : Math.max(margin, at.y - usedH);
  const left = Math.max(margin, Math.min(at.x, vw - margin - Math.max(w, 1)));
  return { left, top: Math.max(margin, Math.min(top, vh - margin - Math.min(usedH, vh - 2 * margin))), maxHeight, side };
}

/* Kbd ---------------------------------------------------------------------- */

/** A key chord drawn as keycaps: "Mod+Shift+." is ⌘⇧. on a Mac and Ctrl Shift . elsewhere. */
export function Kbd({ chord, mac, className }: { chord: string; mac?: boolean; className?: string }) {
  const m = mac ?? isMacLike();
  const parts = chordParts(chord, m);
  return (
    <kbd className={`kbd ${className ?? ''}`} aria-label={parts.join(' ')} data-chord={chord}>
      {parts.map((p, i) => <kbd key={i} className="keycap">{p}</kbd>)}
    </kbd>
  );
}

/* ShortcutRecorder ----------------------------------------------------------- */

export interface ShortcutRecorderProps {
  label: string;
  /** Current chord, or null when unbound. */
  value: string | null;
  /** A new chord, or null to clear. */
  onChange: (chord: string | null) => void;
  /** Return a warning (a clash) for a chord, shown under the field; the app decides whether to keep it. */
  check?: (chord: string) => string | null;
  /** The default, for a Reset button when the value differs. */
  defaultValue?: string | null;
  mac?: boolean;
}

/** Click, press the new keys, done. Escape cancels; Backspace alone clears. */
export function ShortcutRecorder({ label, value, onChange, check, defaultValue, mac }: ShortcutRecorderProps) {
  const [rec, setRec] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const id = useId();
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!rec) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { setRec(false); return; }
    if (e.key === 'Backspace' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { setRec(false); setWarn(null); onChange(null); return; }
    const c = chordFromEvent(e, mac);
    if (!c) return;
    setRec(false);
    setWarn(check?.(c) ?? null);
    onChange(c);
  };
  return (
    <span className="shortcut-recorder" data-recording={rec || undefined}>
      <button type="button" className="shortcut-field" aria-label={`${label}: ${rec ? 'press the new keys' : value ? chordParts(value, mac).join(' ') : 'not set'}`}
        aria-describedby={warn ? `${id}-warn` : undefined} onClick={() => setRec(true)} onBlur={() => setRec(false)} onKeyDown={onKey}>
        {rec ? <span className="shortcut-prompt">Press keys…</span> : value ? <Kbd chord={value} mac={mac} /> : <span className="shortcut-prompt">Not set</span>}
      </button>
      {defaultValue !== undefined && value !== defaultValue && (
        <button type="button" className="shortcut-reset" onClick={() => { setWarn(null); onChange(defaultValue ?? null); }}>Reset</button>
      )}
      {warn && <small id={`${id}-warn`} className="shortcut-warn" role="status">{warn}</small>}
    </span>
  );
}

/* CommandPalette ------------------------------------------------------------- */

export interface PaletteItem {
  id: string;
  label: string;
  /** A second line, e.g. what it does. */
  sub?: string;
  /** Right-hand group name. */
  group?: string;
  /** Chord to show (the app runs it). */
  chord?: string;
  icon?: ReactNode;
  /** Extra nodes before the group (a badge). */
  meta?: ReactNode;
  disabled?: boolean;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /** Already filtered and ranked by the app. */
  items: readonly PaletteItem[];
  query: string;
  onQuery: (q: string) => void;
  onRun: (item: PaletteItem) => void;
  placeholder?: string;
  /** Shown before the field's text (a breadcrumb while picking). */
  crumb?: ReactNode;
  /** Extra controls at the field's end (a filter). */
  tools?: ReactNode;
  /** Backspace in an empty field (leave a sub-list). */
  onBack?: () => void;
  empty?: ReactNode;
  mac?: boolean;
}

/** A search box over a list of commands. Up/Down move, Return runs, Escape closes. */
export function CommandPalette({ open, onClose, items, query, onQuery, onRun, placeholder = 'Search commands', crumb, tools, onBack, empty = 'Nothing matches.', mac }: CommandPaletteProps) {
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const uid = useId();
  useEffect(() => setActive(0), [query, items.length]);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 0); }, [open]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' }); }, [active]);
  if (!open) return null;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); const it = items[active]; if (it && !it.disabled) onRun(it); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onBack && crumb ? onBack() : onClose(); }
    else if (e.key === 'Backspace' && !query && onBack) onBack();
  };
  return (
    <div className="command-scrim" onPointerDown={onClose}>
      <div className="command-palette" role="dialog" aria-label="Command palette" onPointerDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <div className="command-field">
          {crumb && <span className="command-crumb">{crumb}</span>}
          <input ref={input} value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder} spellCheck={false}
            role="combobox" aria-expanded="true" aria-controls={`${uid}-list`} aria-activedescendant={items[active] ? `${uid}-${active}` : undefined} aria-label={placeholder} />
          {tools}
          <Kbd chord="Escape" mac={mac} />
        </div>
        <div ref={list} id={`${uid}-list`} className="command-list" role="listbox" aria-label="Commands">
          {items.map((it, i) => (
            <div key={it.id} id={`${uid}-${i}`} data-index={i} role="option" aria-selected={i === active} aria-disabled={it.disabled || undefined}
              className="command-row" data-active={i === active || undefined} onPointerMove={() => setActive(i)} onClick={() => !it.disabled && onRun(it)}>
              <span className="command-icon" aria-hidden="true">{it.icon}</span>
              <span className="command-label">{it.label}{it.sub && <small>{it.sub}</small>}</span>
              {it.meta}
              {it.chord && <Kbd chord={it.chord} mac={mac} />}
              {it.group && <small className="command-group">{it.group}</small>}
            </div>
          ))}
          {!items.length && <p className="command-empty">{empty}</p>}
        </div>
      </div>
    </div>
  );
}

/* ContextMenu ---------------------------------------------------------------- */

export interface ContextMenuItem {
  id: string;
  label: string;
  run: () => void;
  icon?: ReactNode;
  /** A quiet second line (where a found item came from). */
  sub?: string;
  /** Right-hand text, e.g. a chord drawn with Kbd. */
  hint?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  checked?: boolean;
}
export interface ContextMenuSection { title?: string; items: readonly ContextMenuItem[] }

export interface ContextMenuProps {
  at: { x: number; y: number };
  sections: readonly ContextMenuSection[];
  onClose: () => void;
  title?: string;
  /** With it, a find field sits on top: it returns the items to show for the text (the app ranks them). */
  find?: (q: string) => readonly ContextMenuItem[];
  findPlaceholder?: string;
}

/** A right-click menu at a point that flips and clamps to the viewport (scrolls when tall). Portalled to body so a
 *  parent with backdrop-filter / overflow (e.g. BottomPanel) cannot clip it. Arrows move, Return runs, Escape or Tab closes. */
export function ContextMenu({ at, sections, onClose, title, find, findPlaceholder = 'Find an action' }: ContextMenuProps) {
  const box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const close = useRef(onClose); close.current = onClose;
  const [q, setQ] = useState(''), [active, setActive] = useState(0);
  const seed = placeMenuPoint(at, 240, 280, typeof innerWidth === 'number' ? innerWidth : 1200, typeof innerHeight === 'number' ? innerHeight : 800);
  const [pos, setPos] = useState({ left: seed.left, top: seed.top, maxHeight: seed.maxHeight });
  // Built-in typeahead when the host didn't pass `find` but the menu is long (effects lists, etc.).
  const many = useMemo(() => sections.reduce((n, s) => n + s.items.length, 0) >= 8, [sections]);
  const filter = find ?? (many ? (query: string) => {
    const t = query.trim().toLowerCase();
    return sections.flatMap((s) => s.items).filter((it) => !t || `${it.label} ${it.sub ?? ''} ${it.hint ?? ''} ${it.id}`.toLowerCase().includes(t));
  } : undefined);
  // Place + focus only when the menu opens / moves — NOT when `sections` rebuilds every parent render
  // (Streams meters tick was stealing the click: focus jumped to Find before apply).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof document === 'undefined') return;
    const place = () => {
      const r = el.getBoundingClientRect();
      const next = placeMenuPoint(at, r.width || 240, r.height || 280, innerWidth, innerHeight);
      setPos({ left: next.left, top: next.top, maxHeight: next.maxHeight });
    };
    place();
    const raf = requestAnimationFrame(place);
    (input.current ?? el)?.focus();
    return () => cancelAnimationFrame(raf);
  }, [at.x, at.y]);
  // Remeasure after filter text changes; do not steal focus mid-click.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof document === 'undefined') return;
    const r = el.getBoundingClientRect();
    const next = placeMenuPoint(at, r.width || 240, r.height || 280, innerWidth, innerHeight);
    setPos({ left: next.left, top: next.top, maxHeight: next.maxHeight });
  }, [q, at.x, at.y]);
  useEffect(() => {
    // Outside press closes. Skip window `blur` (stream iframe focus). Arm after a tick so the opening
    // gesture cannot dismiss before the first paint; use composedPath so portal hits count as inside.
    let armed = false;
    const arm = window.setTimeout(() => { armed = true; }, 0);
    const down = (e: Event) => {
      if (!armed || !box.current) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      if (path.includes(box.current) || box.current.contains(e.target as Node)) return;
      close.current();
    };
    const onResize = () => close.current();
    addEventListener('pointerdown', down, true); addEventListener('resize', onResize);
    return () => { clearTimeout(arm); removeEventListener('pointerdown', down, true); removeEventListener('resize', onResize); };
  }, []);
  const found = useMemo(() => (filter && q.trim() ? filter(q) : null), [q, filter]);
  const flat = found ?? sections.flatMap((s) => s.items);
  const runnable = flat.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);
  const cur = runnable.includes(active) ? active : runnable[0] ?? -1;
  // Apply first, then close — closing unmounts the portal; run must not be skipped if focus races.
  const run = (it: ContextMenuItem) => { it.run(); close.current(); };
  const onKey = (e: KeyboardEvent) => {
    const i = runnable.indexOf(cur);
    const step = (d: number) => { e.preventDefault(); if (runnable.length) setActive(runnable[(i + d + runnable.length) % runnable.length]); };
    if (e.key === 'ArrowDown') step(1); else if (e.key === 'ArrowUp') step(-1);
    else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); run(flat[cur]); }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close.current(); }
  };
  let n = 0;
  const row = (it: ContextMenuItem, i: number) => (
    <div key={`${it.id}-${i}`} role={it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'} aria-checked={it.checked} aria-disabled={it.disabled || undefined}
      className="popover-item" data-active={i === cur || undefined} data-danger={it.danger || undefined}
      onPointerMove={() => !it.disabled && setActive(i)}
      // Apply on pointerdown (not click): preventDefault keeps Find from stealing focus, and a canceled
      // pointerdown can suppress the click event — which is why FX / instrument picks looked like no-ops.
      onPointerDown={(e) => {
        if (it.disabled || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        run(it);
      }}>
      <span className="popover-icon" aria-hidden="true">{it.icon ?? (it.checked ? <CheckIcon size={14} /> : null)}</span>
      <span className="popover-label">{it.label}{it.sub && <small>{it.sub}</small>}</span>
      {it.hint ? <span className="popover-hint">{it.hint}</span> : null}
    </div>
  );
  const menu = (
    <div ref={box} className="popover-menu at-point context-menu" role="menu" aria-label={title || 'Actions'} tabIndex={-1}
      style={{ position: 'fixed', left: pos.left, top: pos.top, maxHeight: pos.maxHeight, zIndex: 90 }}
      onKeyDown={onKey} onContextMenu={(e) => e.preventDefault()}>
      {title && <div className="popover-heading context-title">{title}</div>}
      {filter && <span className="focus-ring-box context-find-box"><input ref={input} className="context-find" value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder={findPlaceholder} spellCheck={false} aria-label={findPlaceholder} /></span>}
      <div className="context-menu-body">
        {found ? (found.length ? found.map((it, i) => row(it, i)) : <small className="command-empty">Nothing matches.</small>)
          : sections.map((s, si) => (
            <div key={si} role="group" aria-label={s.title}>
              {si > 0 && <hr className="popover-separator" />}
              {s.title && <div className="popover-heading" role="presentation">{s.title}</div>}
              {s.items.map((it) => row(it, n++))}
            </div>
          ))}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(menu, document.body) : menu;
}

/* DockPanel ------------------------------------------------------------------ */

export type DockSide = 'left' | 'right' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'panel' | 'floating';
export type DockState = 'tab' | 'open' | 'full';

/** Where a panel dropped at (x, y) with size (w, h) docks in a (vw, vh) view: a corner or edge within `snap` px, else floating. */
export function snapDock(x: number, y: number, w: number, h: number, vw: number, vh: number, opts: { snap?: number; edges?: boolean } = {}): DockSide {
  const s = opts.snap ?? 48;
  const left = x <= s, right = x + w >= vw - s, top = y <= s, bottom = y + h >= vh - s;
  if (top && left) return 'top-left';
  if (top && right) return 'top-right';
  if (bottom && left) return 'bottom-left';
  if (bottom && right) return 'bottom-right';
  if (opts.edges !== false) {
    if (left) return 'left';
    if (right) return 'right';
    if (bottom) return 'bottom';
  }
  return 'floating';
}

export interface DockPanelProps {
  title: ReactNode;
  side: DockSide;
  state: DockState;
  onSide: (side: DockSide) => void;
  onState: (state: DockState) => void;
  /** Floating position (top-left), used when side is 'floating'. */
  at?: { x: number; y: number };
  onMove?: (at: { x: number; y: number }) => void;
  /** Sides offered in the dock menu; default all edges and floating. */
  sides?: readonly DockSide[];
  /** Drag the header to move; dropping near an edge or corner docks there. */
  draggable?: boolean;
  /** Allow edges (left, right, bottom) when snapping; corner-only panels (a HUD) set false. */
  edges?: boolean;
  /** Text on the collapsed tab. */
  tabLabel?: ReactNode;
  /** One line shown in the header when collapsed to a strip ('tab' with a strip). */
  strip?: ReactNode;
  tools?: ReactNode;
  onClose?: () => void;
  className?: string;
  style?: CSSProperties;
  /** Colour-mapped controls: up to four colours (CSS colours or var(--track-n)). Inside the panel, any element with
   *  data-accent="1".."4" (a control, and the value it changes on screen) wears that colour, so it is clear which
   *  control moves which value. DOCK_ACCENTS is a default set from the spectrum. */
  accents?: readonly string[];
  /** Keep the title for screen readers but do not show it (a DockDeck zone in tabs mode, whose selected tab names the
   *  panel right beside it). The header keeps its fold button and controls. */
  titleHidden?: boolean;
  /** Kept mounted but not shown (a DockDeck tab that is not in front). */
  hidden?: boolean;
  /** Extra data-* state for styling (DockDeck's opening and closing motion). */
  motion?: 'opening' | 'closing';
  /** The panel element (DockDeck reads its place to dissolve it). */
  panelRef?: (el: HTMLElement | null) => void;
  children: ReactNode;
}

/** Four spectrum colours for colour-mapped controls: blue, gold, mint, pink. */
export const DOCK_ACCENTS = ['var(--track-7)', 'var(--track-2)', 'var(--track-4)', 'var(--track-10)'] as const;

const SIDE_NAME: Record<DockSide, string> = { left: 'Left', right: 'Right', bottom: 'Bottom', 'top-left': 'Top left', 'top-right': 'Top right', 'bottom-left': 'Bottom left', 'bottom-right': 'Bottom right', panel: 'Side panel', floating: 'Floating' };

/** One header control: a 15 px mark in a 28 px target (44 px on touch), named by a tooltip with its key. */
function DockBtn({ label, chord, tip, danger, onClick, children }: { label: string; chord: string; tip: 'top' | 'bottom'; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip side={tip} content={<span className="dock-tip">{label}<Kbd chord={chord} /></span>}>
      <button type="button" className="dock-btn" data-danger={danger ? '' : undefined} aria-label={label} aria-keyshortcuts={chord} onClick={onClick}>{children}</button>
    </Tooltip>
  );
}

/** A panel that docks to an edge or corner, or floats. Collapsed it is a tab (or a one-line strip); open it shows its
 *  body; full fills the view. The app keeps side, state and position (and saves them). */
export function DockPanel({ title, side, state, onSide, onState, at, onMove, sides = ['left', 'right', 'bottom', 'floating'], draggable = true, edges = true, tabLabel, strip, tools, onClose, className, style, accents, hidden, titleHidden, motion, panelRef, children }: DockPanelProps) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number; id: number } | null>(null);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const bodyId = useId();
  const down = (e: RPointerEvent) => {
    if (!draggable || state === 'full' || (e.target as HTMLElement).closest('button, input, select, a')) return;
    const r = box.current!.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    captureDrag(e);
  };
  const move = (e: RPointerEvent) => { const d = drag.current; if (d) setLive({ x: e.clientX - d.dx, y: e.clientY - d.dy }); };
  const up = () => {
    const d = drag.current; drag.current = null;
    if (!d || !live) return;
    const r = box.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(live.x, innerWidth - r.width)), y = Math.max(0, Math.min(live.y, innerHeight - r.height));
    const to = snapDock(x, y, r.width, r.height, innerWidth, innerHeight, { edges });
    setLive(null);
    onSide(sides.includes(to) ? to : 'floating');
    if (to === 'floating' || !sides.includes(to)) onMove?.({ x, y });
  };
  const nextOf = sides[(sides.indexOf(side) + 1) % sides.length];
  const nextSide = () => onSide(nextOf);
  const toggleFull = () => onState(state === 'full' ? 'open' : 'full');
  const pos: CSSProperties = live ? { left: live.x, top: live.y } : side === 'floating' && at
    // a saved spot is kept on screen live (a layout saved on a desktop, then opened on a phone or after a rotation)
    ? { left: `clamp(0px, ${at.x}px, calc(100vw - 160px))`, top: `clamp(0px, ${at.y}px, calc(100dvh - 44px))` } : {};
  const collapsed = state === 'tab';
  const fold = () => onState(collapsed ? 'open' : 'tab');
  // tooltips open away from the edge the panel sits on
  const tipSide = (live ? 'floating' : side).startsWith('bottom') ? 'top' : 'bottom';
  const tint = accents ? Object.fromEntries(accents.slice(0, 4).map((c, i) => [`--accent-${i + 1}`, c])) : null;
  return (
    <section ref={(el) => { box.current = el as HTMLDivElement | null; panelRef?.(el); }} data-motion={motion} className={`dock-panel ${className ?? ''}`} data-side={live ? 'floating' : side} data-state={state} data-dragging={live ? true : undefined}
      data-accents={accents ? '' : undefined} hidden={hidden || undefined}
      aria-label={typeof title === 'string' ? title : undefined} style={{ ...style, ...tint, ...pos }}>
      <header className="dock-head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setLive(null); }}
        onKeyDown={(e) => {
          // the header's own keys, only while focus is on the header (the body keeps every key for itself)
          if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !(e.target as HTMLElement).closest('.dock-head')) return;
          const k = e.key.toLowerCase();
          const run = k === 'm' && !collapsed ? nextSide : k === 'f' && !collapsed ? toggleFull : k === 'c' ? fold : k === 'escape' && onClose ? onClose : null;
          if (run) { e.preventDefault(); e.stopPropagation(); run(); }
        }}>
        <button type="button" className="dock-title" data-quiet={titleHidden ? '' : undefined} aria-expanded={!collapsed} aria-controls={bodyId} onClick={fold}>
          {titleHidden ? <span className="visually-hidden">{typeof title === 'string' ? title : tabLabel ?? title}</span> : collapsed && tabLabel ? tabLabel : title}
        </button>
        {collapsed && strip ? <span className="dock-strip">{strip}</span> : null}
        <span className="dock-tools">
          {!collapsed && tools}
          {/* the panel's own controls rest dim and light up when the pointer or focus reaches the header (always lit on touch) */}
          <span className="dock-ctl">
            {!collapsed && <DockBtn tip={tipSide} label={`Move to ${SIDE_NAME[nextOf].toLowerCase()}`} chord="M" onClick={nextSide}><DockSideIcon /></DockBtn>}
            {!collapsed && <DockBtn tip={tipSide} label={state === 'full' ? 'Restore size' : 'Expand to full'} chord="F" onClick={toggleFull}>{state === 'full' ? <RestoreIcon /> : <ExpandIcon />}</DockBtn>}
            <DockBtn tip={tipSide} label={collapsed ? 'Unfold' : 'Fold to strip'} chord="C" onClick={fold}><ChevronUpIcon style={{ rotate: collapsed ? '0deg' : '180deg' }} /></DockBtn>
            {onClose && <><span className="dock-sep" aria-hidden="true" /><DockBtn tip={tipSide} label="Close" chord="Escape" danger onClick={onClose}><CloseIcon /></DockBtn></>}
          </span>
        </span>
      </header>
      <div id={bodyId} className="dock-body" hidden={collapsed}>{!collapsed && children}</div>
    </section>
  );
}
