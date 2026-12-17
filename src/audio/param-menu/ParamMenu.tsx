// maia-ui ParamMenu: the right-click menu every parameter control shares. New in maia-ui (17 Dec 2026), built here, not
// in Merope; drawn with ContextMenu, style source merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).
// Used by Knob, Dial, Fader, Slider, HardwareSlider and InlineNumber; ContextMenuHost draws it and any page menu.
//
// A page mounts one <ContextMenuHost />. Then every parameter control opens the standard menu on a right-click, a
// Ctrl-click, Shift+F10 or the context-menu key: Reset to Default, Type a Value…, Copy Value and Paste Value, plus the
// control's own `menu` sections. With no host mounted the controls leave the browser's menu alone.
import { useEffect, useSyncExternalStore, type KeyboardEvent as RKeyboardEvent, type MouseEvent as RMouseEvent } from 'react';
import { ContextMenu, type ContextMenuItem, type ContextMenuSection } from '../../components/Command';
import { promptText } from '../../components/Hosts';
import { parseInlineNumber } from '../../inputs/inline-number/InlineNumber';
import { clamp, trimNum } from '../../lib/drag';

/** What a parameter control hands the menu: its name, range, value and how to set it. */
export interface ParamTarget {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** The value as shown ("1.2 kHz"). Default: the number. */
  display?: string;
  defaultValue?: number;
  disabled?: boolean;
  onChange(v: number): void;
  /** One menu edit is one gesture (one undo step, one host automation touch). */
  onGesture?(phase: 'start' | 'end'): void;
  /** Reads typed text into a value. With it, Type a Value… is always offered; without it, only when the shown text is
   *  the value itself (see paramTypable). */
  parse?(text: string): number | null;
  /** The page's own sections, after the standard ones; false turns the menu off for this control. */
  menu?: ParamMenuExtra;
}
/** A control's own menu sections (see ParamTarget.menu). */
export type ParamMenuExtra = false | readonly ContextMenuSection[];

/** The value held by Copy Value, for Paste Value on any control in the page. */
let copied: number | null = null;
/** What Copy Value holds now, or null (for tests and pages). */
export const copiedParamValue = (): number | null => copied;
/** Empties the value Copy Value holds (for tests). */
export const clearCopiedParamValue = (): void => { copied = null; };

/** A value put in range and on the step grid. Pure. */
export function paramSnap(v: number, min: number, max: number, step = 0.01): number {
  return clamp(Number((Math.round((v - min) / step) * step + min).toFixed(6)), min, max);
}

/** Whether typing a plain number sets this control: true when the shown text has no number at all ("Off"), or its
 *  number is the value to the precision shown ("1.2 kHz" for 1234). False when the control shows something else than
 *  its value (a 0 to 1 position shown in Hz), where a typed number would land wrong. Pure (tested). */
export function paramTypable(display: string | undefined, value: number): boolean {
  if (display === undefined) return true;
  const m = display.trim().replace(',', '.').match(/^([+-]?(?:\d+\.?(\d*)|\.(\d+)))\s*(k)?/i);
  if (!m) return !/\d/.test(display);
  const decimals = (m[2] ?? m[3] ?? '').length;
  const scale = m[4] ? 1000 : 1;
  const shown = Number(m[1]) * scale;
  const res = 10 ** -decimals * scale;
  return Math.abs(shown - value) <= res / 2 + 1e-9 * Math.max(1, Math.abs(value));
}

/** Sets a value as one gesture, snapped and clamped; nothing when it would not change. */
export function paramApply(t: ParamTarget, v: number): void {
  const n = paramSnap(v, t.min, t.max, t.step);
  if (n === t.value) return;
  t.onGesture?.('start');
  t.onChange(n);
  t.onGesture?.('end');
}

/** Asks for a typed value (on promptText) and sets it. */
export async function typeParamValue(t: ParamTarget): Promise<void> {
  const step = t.step ?? 0.01;
  const shown = (v: number) => trimNum(v, step);
  const text = await promptText({
    title: `Type a Value for ${t.label}`, ok: 'Set', body: `From ${shown(t.min)} to ${shown(t.max)}.`,
    // Empty, with the value as its placeholder, so typing starts a new value (the field doesn't select what's in it).
    input: { value: '', placeholder: t.display ?? shown(t.value) },
  });
  if (text === null) return;
  const v = (t.parse ?? parseInlineNumber)(text);
  if (v !== null && Number.isFinite(v)) paramApply(t, v);
}

/** What the standard items do, so a test can watch them. */
export interface ParamMenuDeps {
  copied: number | null;
  copy(v: number, shown: string): void;
  type(t: ParamTarget): void;
}

const defaultDeps = (): ParamMenuDeps => ({
  copied,
  copy: (v, shown) => {
    copied = v;
    try { void navigator.clipboard?.writeText(shown).catch(() => {}); } catch { /* no clipboard here */ }
  },
  type: (t) => { void typeParamValue(t); },
});

/** The standard menu for a parameter control: Reset to Default (with a default), Type a Value… (where typing works),
 *  Copy Value and Paste Value, then the control's own sections. A disabled control gets Copy Value only. Pure apart
 *  from what its items do when run (tested). */
export function paramMenuSections(t: ParamTarget, deps: ParamMenuDeps = defaultDeps()): ContextMenuSection[] {
  const shown = t.display ?? trimNum(t.value, t.step ?? 0.01);
  const copy: ContextMenuItem = { id: 'param-copy', label: 'Copy Value', sub: shown, run: () => deps.copy(t.value, shown) };
  if (t.disabled) return [{ items: [copy] }, ...(t.menu || [])];
  const edit: ContextMenuItem[] = [];
  if (t.defaultValue !== undefined) {
    const d = t.defaultValue;
    edit.push({ id: 'param-reset', label: 'Reset to Default', disabled: paramSnap(d, t.min, t.max, t.step) === t.value, run: () => paramApply(t, d) });
  }
  if (t.parse || paramTypable(t.display, t.value)) edit.push({ id: 'param-type', label: 'Type a Value…', run: () => deps.type(t) });
  const held = deps.copied;
  const paste: ContextMenuItem = {
    id: 'param-paste', label: 'Paste Value', disabled: held === null,
    sub: held === null ? undefined : trimNum(paramSnap(held, t.min, t.max, t.step), t.step ?? 0.01),
    run: () => { if (held !== null) paramApply(t, held); },
  };
  return [...(edit.length ? [{ items: edit }] : []), { items: [copy, paste] }, ...(t.menu || [])];
}

/** The keys that open a focused control's menu: the context-menu key, and Shift+F10. Pure (tested). */
export const isMenuKey = (e: { key: string; shiftKey: boolean }): boolean => e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey);

/** A press that is a menu request, not the start of a drag: the right button, or Ctrl with the left on a Mac (the
 *  browser sends a contextmenu event after it). Pure (tested). */
export const isMenuPress = (e: { button: number; ctrlKey: boolean }, mac = isMac()): boolean => e.button === 2 || (mac && e.button === 0 && e.ctrlKey);
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

/* The one open menu ------------------------------------------------------------ */

export interface OpenMenu {
  at: { x: number; y: number };
  sections: readonly ContextMenuSection[];
  title?: string;
  /** Focus goes back here when the menu closes (the control a key opened it from). */
  returnFocus?: HTMLElement | null;
}

let open: OpenMenu | null = null;
let hosts = 0;
const subs = new Set<() => void>();
const changed = () => subs.forEach((f) => f());

/** Whether a ContextMenuHost is mounted (the controls only take over the right-click then). */
export const contextMenuHosted = (): boolean => hosts > 0;

/** Opens a menu at a point, in the page's ContextMenuHost, closing any other. False with no host mounted. */
export function openContextMenu(m: OpenMenu): boolean {
  if (!hosts) return false;
  open = m;
  changed();
  return true;
}
/** Closes the open menu, if any. */
export function closeContextMenu(): void {
  if (!open) return;
  const back = open.returnFocus;
  open = null;
  changed();
  if (back && back.isConnected) back.focus();
}
/** The menu open now, or null (for tests). */
export const openContextMenuNow = (): OpenMenu | null => open;

/** Where a menu opened from the keyboard sits: under the element's middle. Pure. */
export function menuPointFor(r: { left: number; bottom: number; width: number }): { x: number; y: number } {
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.bottom + 4) };
}

/** Opens a parameter control's menu. False when it has no menu (or there is no host). */
export function openParamMenu(t: ParamTarget, at: { x: number; y: number }, from?: HTMLElement | null): boolean {
  if (t.menu === false) return false;
  return openContextMenu({ at, title: t.label, sections: paramMenuSections(t), returnFocus: from });
}

/** A control's menu waiting for its event to reach the document: a menu an ancestor opens for the same press (and
 *  stops there, as rakar's macro and control menus do) wins over the standard one. */
const pending = new WeakMap<Event, { t: ParamTarget; at: { x: number; y: number }; from: HTMLElement | null }>();

/** Marks an event as asking for a control's menu; the host opens it if no ancestor stops the event first. */
export function askParamMenu(ev: Event, t: ParamTarget, at: { x: number; y: number }, from: HTMLElement | null = null): void {
  pending.set(ev, { t, at, from });
}
/** Opens the menu an event asked for, if it did (the host calls it once the event reached the document). */
export function answerParamMenu(ev: Event): boolean {
  const p = pending.get(ev);
  if (!p) return false;
  pending.delete(ev);
  return openParamMenu(p.t, p.at, p.from);
}

/** What a control spreads on its focusable element to get the standard menu: the right-click (and Ctrl-click), and a
 *  `menuKey` its own onKeyDown calls first (true when the key asks for the menu). The menu opens once the event reaches
 *  the document, so an ancestor with its own menu that stops the event keeps the right-click. */
export function paramMenuHandlers(t: ParamTarget) {
  return {
    onContextMenu: (e: RMouseEvent<HTMLElement>) => {
      if (t.menu === false || !hosts) return;
      e.preventDefault();
      askParamMenu(e.nativeEvent, t, { x: e.clientX, y: e.clientY }, e.currentTarget);
    },
    menuKey: (e: RKeyboardEvent<HTMLElement>): boolean => {
      if (!isMenuKey(e) || t.menu === false || !hosts) return false;
      e.preventDefault();
      askParamMenu(e.nativeEvent, t, menuPointFor(e.currentTarget.getBoundingClientRect()), e.currentTarget);
      return true;
    },
  };
}

/** Draws the menu a control or the page opened (openContextMenu). Mount one, near the app's root. */
export function ContextMenuHost() {
  const m = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => open, () => open);
  useEffect(() => {
    hosts++;
    // Last in line (the document, bubbling): a control's menu opens only when nothing above it took the event.
    const answer = (e: Event) => { answerParamMenu(e); };
    document.addEventListener('contextmenu', answer);
    document.addEventListener('keydown', answer);
    return () => {
      document.removeEventListener('contextmenu', answer);
      document.removeEventListener('keydown', answer);
      hosts--;
      if (!hosts) { open = null; changed(); }
    };
  }, []);
  if (!m) return null;
  return <ContextMenu key={`${m.at.x},${m.at.y}`} at={m.at} title={m.title} sections={m.sections} onClose={closeContextMenu} />;
}
