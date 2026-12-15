// maia-ui comfort controls, new in maia-ui in the style of merope src/styles/prefs.css (the glass sheet, toggle rows)
// @ snapshot/flow-engine (df1621e): useComfort (the settings in force and a setter), ComfortPanel (every setting, for a
// settings page or Setup) and ComfortMenu (a one-click toolbar button that opens the panel). Docs: docs/comfort.md.

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  comfort, comfortActive, comfortState, defaultComfort, installComfort, resolveComfort, setCorners, setPanelOpacity, subscribeComfort, togglePerformanceMode,
  CORNER_DEFAULT, CORNER_MAX, CORNER_MIN, CORNER_STEP, PANEL_OPACITY_DEFAULT, PANEL_OPACITY_MAX, PANEL_OPACITY_MIN, PANEL_OPACITY_STEP,
  type ComfortFollow, type ComfortPrefs, type ComfortState,
} from '../theme/comfort';
import { chordMatches, formatChord } from '../keys';
import { Segmented, Slider, Toggle } from './Controls';
import { BoltIcon, ComfortIcon } from './Icons';
import { IconButton } from './Buttons';
import { CapabilityControl } from './Capability';

const subscribe = (f: () => void) => {
  const a = subscribeComfort(f);
  const b = comfort.subscribe(f);
  return () => { a(); b(); };
};
const getPrefs = () => comfort.get();
// What a prerendered page was drawn with: the defaults, no OS settings and no saved choice. Hydration must match it,
// so the server snapshot is this, never the live state (6 Dec 2026: an OS Reduce Motion lit the comfort dot during
// hydration and React threw #418). The live state follows right after hydration.
const SERVER_PREFS = defaultComfort();
const SERVER_STATE = resolveComfort(SERVER_PREFS);
const serverState = () => SERVER_STATE;
const serverPrefs = () => SERVER_PREFS;

/** The comfort settings: `state` is what is in force (OS folded in), `prefs` what was chosen, `set` changes them. */
export function useComfort(): { state: ComfortState; prefs: ComfortPrefs; set: (p: Partial<ComfortPrefs>) => void } {
  useEffect(installComfort, []);
  const state = useSyncExternalStore(subscribe, comfortState, serverState);
  const prefs = useSyncExternalStore(subscribe, getPrefs, serverPrefs);
  return { state, prefs, set: comfort.set };
}

const FOLLOW: readonly { value: ComfortFollow; label: string }[] = [
  { value: 'system', label: 'System' }, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' },
];

function FollowRow({ label, description, value, onChange, inForce }: {
  label: string; description: string; value: ComfortFollow; onChange: (v: ComfortFollow) => void; inForce: boolean;
}) {
  const id = useId();
  return (
    <div className="comfort-row">
      <div className="comfort-copy">
        <span className="toggle-label" id={id}>{label}</span>
        <span className="toggle-description">{description}{value === 'system' ? ` Now ${inForce ? 'on' : 'off'} (from the system).` : ''}</span>
      </div>
      <Segmented label={label} value={value} options={FOLLOW} onChange={onChange} />
    </div>
  );
}

/** Panel opacity: a slider from 40 to 100% (step 5; double-click resets to 80), a Follow system switch (the default,
 *  solid when the OS reduces transparency) and a live preview. Solid and locked while Reduce transparency is on. */
export function PanelOpacityControl() {
  const { state, prefs } = useComfort();
  const locked = state.reduceTransparency;
  const system = prefs.panelOpacity === 'system';
  const shown = `${state.panelOpacity}%`;
  const note = locked ? ' Solid while Reduce transparency is on.' : system ? ' Following the system.' : '';
  return (
    <div className="comfort-row comfort-opacity">
      <Slider label="Panel opacity" value={state.panelOpacity} min={PANEL_OPACITY_MIN} max={PANEL_OPACITY_MAX} step={PANEL_OPACITY_STEP}
        display={shown} defaultValue={PANEL_OPACITY_DEFAULT} disabled={locked} effects={false} onChange={(v) => setPanelOpacity(v)} />
      <span className="toggle-description">How solid panels, docks, menus and dialogs are.{note}</span>
      <div className="comfort-opacity-preview" aria-hidden="true">
        <div className="comfort-opacity-glass"><span>Panel</span><span>{shown}</span></div>
      </div>
      <Toggle label="Follow system" description={`${PANEL_OPACITY_DEFAULT}%, or solid when the system reduces transparency.`}
        checked={system} onChange={(on) => setPanelOpacity(on ? 'system' : state.panelOpacity)} />
    </div>
  );
}

/** Corner roundness: a slider from square (0 %) to rounder (150 %) over the radius tokens, step 10; double-click
 *  resets to 100 %. Pills (chips, tags, the collapsed pop bubble) keep their shape. A live preview: a panel with rows. */
export function CornerRoundnessControl() {
  const { state } = useComfort();
  const shown = `${state.corners}%`;
  return (
    <div className="comfort-row comfort-corners">
      <Slider label="Corner roundness" value={state.corners} min={CORNER_MIN} max={CORNER_MAX} step={CORNER_STEP}
        display={shown} defaultValue={CORNER_DEFAULT} effects={false} onChange={(v) => setCorners(v)} />
      <span className="toggle-description">How rounded panels, dialogs, menus, cards and list rows are. Chips and tags stay pills.</span>
      <div className="comfort-corners-preview" aria-hidden="true">
        <span className="comfort-corners-row" data-on="">Selected row</span>
        <span className="comfort-corners-row">Row</span>
      </div>
    </div>
  );
}

export interface ComfortPanelProps {
  /** Show the Quiet UI sounds switch (only where the app makes UI sounds). Default false. */
  sounds?: boolean;
  /** Show the Page weight row (capability tier: Auto, Full, Lite, Basic; docs/capability.md). Default false. */
  weight?: boolean;
  /** Show the Corner roundness row (a look setting rather than comfort; a Look and feel page shows it). Default false. */
  corners?: boolean;
  /** Extra rows an app adds (e.g. its own effects level). */
  children?: ReactNode;
}

/** Every comfort setting, for a settings page, Setup or the ComfortMenu popover. Changes apply at once. */
export function ComfortPanel({ sounds = false, weight = false, corners = false, children }: ComfortPanelProps) {
  const { state, prefs, set } = useComfort();
  return (
    <div className="comfort-panel">
      <FollowRow label="Reduce motion" description="Stops movement, parallax and looping animation." value={prefs.motion} inForce={state.reduceMotion} onChange={(motion) => set({ motion })} />
      <FollowRow label="No flashing" description="Caps flashes, strobes and fast brightness changes." value={prefs.flashing} inForce={state.noFlashing} onChange={(flashing) => set({ flashing })} />
      <Toggle label="Calm visuals" description="Pauses background shaders and ambient effects." checked={prefs.calm} onChange={(calm) => set({ calm })} />
      <FollowRow label="Reduce transparency" description="Solid panels instead of glass and blur." value={prefs.transparency} inForce={state.reduceTransparency} onChange={(transparency) => set({ transparency })} />
      <PanelOpacityControl />
      {corners ? <CornerRoundnessControl /> : null}
      <FollowRow label="Higher contrast" description="Brighter text and stronger edges." value={prefs.contrast} inForce={state.moreContrast} onChange={(contrast) => set({ contrast })} />
      {weight ? <CapabilityControl /> : null}
      {sounds ? <Toggle label="Quiet UI sounds" description="No clicks, ticks or chimes from the interface. Music still plays." checked={prefs.quietSounds} onChange={(quietSounds) => set({ quietSounds })} /> : null}
      {children}
    </div>
  );
}

/** The default shortcut for opening the comfort menu. */
export const COMFORT_SHORTCUT = 'Mod+Alt+M';

export interface ComfortMenuProps {
  /** Show the Quiet UI sounds switch. */
  sounds?: boolean;
  /** Show the Page weight row (capability tier). */
  weight?: boolean;
  /** Which way the popover opens from the button. Default 'end' (right-aligned). */
  align?: 'start' | 'end';
  /** Open upward (for a button at the bottom of a rail). */
  up?: boolean;
  /** Keyboard shortcut that opens it from anywhere on the page; null for none. Default COMFORT_SHORTCUT. */
  shortcut?: string | null;
  /** Button size class, matching IconButton's scale. */
  size?: 'sm' | 'md' | 'lg';
  /** A one-word caption under the button (see Captioned), e.g. COMFORT_CAPTIONS.comfort. */
  caption?: string;
  /** The icon's size in px; default follows `size` (13, 15, 18). */
  glyph?: number;
  className?: string;
}

/** The words ComfortControls shows under its buttons with `captions`: what each one is for, in one word. */
export const COMFORT_CAPTIONS = { performance: 'Lighter', comfort: 'Calmer' } as const;
const glyphPx = (size: 'sm' | 'md' | 'lg', glyph?: number) => glyph ?? (size === 'sm' ? 13 : size === 'lg' ? 18 : 15);

/** One-click comfort button for a header or rail: opens the ComfortPanel in a small glass popover. A dot on the button
 *  shows when any setting is turned on. Escape or a click outside closes it, and focus goes back to the button. */
export function ComfortMenu({ sounds = false, weight = false, align = 'end', up = false, shortcut = COMFORT_SHORTCUT, size = 'md', caption, glyph, className }: ComfortMenuProps) {
  const [open, setOpen] = useState(false);
  const { state } = useComfort();
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const [pos, setPos] = useState<CSSProperties>({});

  // Portalled to <body> with a fixed position by the button, so a rail with overflow hidden can't clip it.
  useLayoutEffect(() => {
    if (!open || !button.current) return;
    const place = () => {
      const r = button.current!.getBoundingClientRect();
      const w = Math.min(360, innerWidth - 16);
      const left = Math.max(8, Math.min(align === 'end' ? r.right - w : r.left, innerWidth - w - 8));
      setPos(up ? { left, bottom: Math.max(8, innerHeight - r.top + 6), width: w } : { left, top: r.bottom + 6, width: w });
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [open, align, up]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => { if (chordMatches(e, shortcut)) { e.preventDefault(); setOpen((o) => !o); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [shortcut]);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>('button')?.focus();
    const down = (e: Event) => { const t = e.target as Node; if (!wrap.current?.contains(t) && !panel.current?.contains(t)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    addEventListener('pointerdown', down, true);
    addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', down, true); removeEventListener('keydown', key); };
  }, [open]);

  const hint = shortcut ? ` (${formatChord(shortcut)})` : '';
  return (
    <span ref={wrap} className={['comfort-menu', caption ? 'captioned' : '', className ?? ''].filter(Boolean).join(' ')}>
      <IconButton ref={button} size={size} aria-label="Comfort and motion settings"
        title={`Comfort: less motion, no flashing, calmer visuals${hint}`} aria-expanded={open} aria-controls={open ? id : undefined}
        pressed={comfortActive(state) || undefined} onClick={() => setOpen(!open)}>
        <ComfortIcon size={glyphPx(size, glyph)} />
        {comfortActive(state) ? <span className="comfort-dot" aria-hidden="true" /> : null}
      </IconButton>
      {caption ? <small className="captioned-word" aria-hidden="true">{caption}</small> : null}
      {open && typeof document !== 'undefined' ? createPortal(
        <div ref={panel} id={id} role="dialog" aria-label="Comfort" className="comfort-popover" style={pos}>
          <div className="comfort-head">Comfort{hint ? <span className="comfort-hint">{formatChord(shortcut!)}</span> : null}</div>
          <ComfortPanel sounds={sounds} weight={weight} />
        </div>, document.body,
      ) : null}
    </span>
  );
}

/** The default shortcut for Performance mode. */
export const PERFORMANCE_SHORTCUT = 'Mod+Alt+P';

export interface PerformanceToggleProps {
  /** Keyboard shortcut that flips it from anywhere on the page; null for none. Default PERFORMANCE_SHORTCUT. */
  shortcut?: string | null;
  size?: 'sm' | 'md' | 'lg';
  /** Show a small "Perf" label beside the bolt while it is on. Default true; off when there is a caption (the lit
   *  button and its word already say it). */
  indicator?: boolean;
  /** A one-word caption under the button (see Captioned), e.g. COMFORT_CAPTIONS.performance. */
  caption?: string;
  /** The icon's size in px; default follows `size` (13, 15, 18). */
  glyph?: number;
  className?: string;
}

/** One click for Performance mode, for power users: decorative motion, shaders, halos, swarms, glows and idle
 *  animation off, meters and analysers at a low frame rate; contrast and colour stay as they are. Remembered per
 *  device (the comfort store). Sits beside ComfortMenu; a lit bolt and a "Perf" tag show while it is on. */
export function PerformanceToggle({ shortcut = PERFORMANCE_SHORTCUT, size = 'md', indicator, caption, glyph, className }: PerformanceToggleProps) {
  const tag = indicator ?? !caption;
  const { state } = useComfort();
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => { if (chordMatches(e, shortcut)) { e.preventDefault(); togglePerformanceMode(); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [shortcut]);
  const hint = shortcut ? ` (${formatChord(shortcut)})` : '';
  return (
    <span className={['perf-toggle', caption ? 'captioned' : '', className ?? ''].filter(Boolean).join(' ')} data-on={state.performance || undefined}>
      <IconButton size={size} aria-label="Performance mode" pressed={state.performance}
        title={`Performance mode: ${state.performance ? 'on' : 'off'}. Lighter on this device: less visual noise, meters at a low frame rate${hint}`}
        onClick={() => togglePerformanceMode()}>
        <BoltIcon size={glyphPx(size, glyph)} />
      </IconButton>
      {caption ? <small className="captioned-word" aria-hidden="true">{caption}</small> : null}
      {tag && state.performance ? <span className="perf-tag" aria-hidden="true">Perf</span> : null}
    </span>
  );
}

/** ComfortMenu and PerformanceToggle side by side: what a header or rail mounts. `captions` puts a word under each
 *  (COMFORT_CAPTIONS: Lighter, Calmer) so people can tell what they are for; `glyph` sets the icons' size so the pair
 *  matches other icon buttons in the same row. */
export function ComfortControls({ sounds = false, weight = false, size = 'md', align = 'end', up = false, captions = false, glyph }: Pick<ComfortMenuProps, 'sounds' | 'weight' | 'size' | 'align' | 'up' | 'glyph'> & { captions?: boolean }) {
  return (
    <span className={captions ? 'comfort-controls captioned-row' : 'comfort-controls'}>
      <PerformanceToggle size={size} glyph={glyph} caption={captions ? COMFORT_CAPTIONS.performance : undefined} />
      <ComfortMenu sounds={sounds} weight={weight} size={size} align={align} up={up} glyph={glyph} caption={captions ? COMFORT_CAPTIONS.comfort : undefined} />
    </span>
  );
}
