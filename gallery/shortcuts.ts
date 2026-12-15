// The library's keyboard shortcuts (15 Dec 2026), Storybook's set: Alt+arrows step through the components, F is full
// screen, S the sidebar, A the inspector, / or Cmd/Ctrl+K the search, ? this list. Pure: a key event goes in, an action
// (or nothing) comes out, so a test can check every key without a DOM. playground.tsx does what the action says.
import { chordFromEvent, type KeyEventLike } from '../src/keys';

export type ShortcutAction = 'prev' | 'next' | 'full' | 'leaveFull' | 'sidebar' | 'inspector' | 'search' | 'help';

/** What the menu lists: the chords (as Kbd draws them) and what they do, in the order they are shown. */
export const SHORTCUTS: readonly { chords: readonly string[]; label: string }[] = [
  { chords: ['Alt+ArrowUp', 'Alt+ArrowLeft'], label: 'Previous component' },
  { chords: ['Alt+ArrowDown', 'Alt+ArrowRight'], label: 'Next component' },
  { chords: ['f'], label: 'Full screen (Esc or F leaves it)' },
  { chords: ['s'], label: 'Show or hide the sidebar' },
  { chords: ['a'], label: 'Show or hide the inspector' },
  { chords: ['/', 'Mod+k'], label: 'Search the components' },
  { chords: ['Shift+/'], label: 'This list' },
];

/** The chord each action answers to (Ctrl+K works on a Mac too, beside Cmd+K). */
const KEYS: Record<string, ShortcutAction> = {
  'Alt+ArrowUp': 'prev', 'Alt+ArrowLeft': 'prev', 'Alt+ArrowDown': 'next', 'Alt+ArrowRight': 'next',
  f: 'full', s: 'sidebar', a: 'inspector', '/': 'search', 'Mod+k': 'search', 'Ctrl+k': 'search', 'Shift+/': 'help',
};

/** The bits of an element the typing check reads (an HTMLElement has them all). */
export interface TargetLike { tagName?: string; type?: string; isContentEditable?: boolean; getAttribute?: (name: string) => string | null }

const NOT_TEXT = new Set(['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file', 'image']);
const TEXT_ROLES = new Set(['textbox', 'searchbox', 'combobox', 'spinbutton']);

/** Is the key going into a field (a text input, a text area, a select, something editable)? */
export function isTyping(t: TargetLike | null | undefined): boolean {
  if (!t) return false;
  const tag = (t.tagName ?? '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NOT_TEXT.has((t.type ?? 'text').toLowerCase());
  if (t.isContentEditable) return true;
  const role = t.getAttribute?.('role');
  return !!role && TEXT_ROLES.has(role);
}

export interface ShortcutEvent extends KeyEventLike { target?: unknown; defaultPrevented?: boolean; isComposing?: boolean; repeat?: boolean }
export interface ShortcutState { full: boolean; help: boolean }

/** The action a key press asks for, or null. Nothing while typing in a field (but Cmd/Ctrl+K still finds the search),
 *  nothing a control already used, nothing held down for toggles. With the menu open only ? (to close it) counts; the
 *  menu takes its own Escape. In full screen, Escape leaves it. */
export function shortcutFor(e: ShortcutEvent, state: ShortcutState, mac?: boolean): ShortcutAction | null {
  if (e.defaultPrevented || e.isComposing) return null;
  const chord = chordFromEvent(e, mac);
  if (!chord) return null;
  if (state.help) return chord === 'Shift+/' ? 'help' : null;
  const action = chord === 'Escape' ? (state.full ? 'leaveFull' : null) : KEYS[chord] ?? null;
  if (!action) return null;
  if (isTyping(e.target as TargetLike | null) && chord !== 'Mod+k' && chord !== 'Ctrl+k') return null;
  if (e.repeat && action !== 'prev' && action !== 'next') return null;
  return action;
}
