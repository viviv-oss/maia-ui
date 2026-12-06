// Key chords as plain strings, so shortcuts can be stored, compared, shown and rebound without a DOM.
// A chord is "Mod+Shift+K": modifiers in a fixed order (Mod, Ctrl, Alt, Shift, Meta), then one key. Mod is Command on
// a Mac and Control elsewhere, so one binding works on both. Keys are lower-case letters and digits, punctuation by
// its unshifted character ("." "/" "[") and named keys as the DOM names them ("Escape", "Enter", "ArrowUp", "F1").
// Letters, digits and punctuation come from the key's physical place (event.code), so Option and Shift never change
// the key: Option+Shift+. is still ".".

export interface Chord { mod: boolean; ctrl: boolean; alt: boolean; shift: boolean; meta: boolean; key: string }
export interface KeyEventLike { key: string; code?: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean }

export const isMacLike = (): boolean =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? navigator.userAgent);

const MODS = ['Mod', 'Ctrl', 'Alt', 'Shift', 'Meta'] as const;
const ALIAS: Record<string, string> = {
  cmd: 'Mod', command: 'Mod', '⌘': 'Mod', mod: 'Mod', ctrl: 'Ctrl', control: 'Ctrl', '⌃': 'Ctrl',
  alt: 'Alt', option: 'Alt', opt: 'Alt', '⌥': 'Alt', shift: 'Shift', '⇧': 'Shift', meta: 'Meta', win: 'Meta', super: 'Meta',
};
const NAMED: Record<string, string> = {
  esc: 'Escape', escape: 'Escape', enter: 'Enter', return: 'Enter', space: 'Space', ' ': 'Space', tab: 'Tab',
  backspace: 'Backspace', delete: 'Delete', del: 'Delete', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
  arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', home: 'Home', end: 'End',
  pageup: 'PageUp', pagedown: 'PageDown', plus: '=', comma: ',', period: '.', slash: '/',
};
/** Shifted punctuation back to its key (a US layout), so "?" reads as Shift+/. */
const SHIFTED: Record<string, string> = { '?': '/', '>': '.', '<': ',', ':': ';', '"': "'", '{': '[', '}': ']', '|': '\\', '+': '=', _: '-', '~': '`', '!': '1', '@': '2', '#': '3', $: '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0' };
const CODE: Record<string, string> = {
  Period: '.', Comma: ',', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  Minus: '-', Equal: '=', Backquote: '`', Space: 'Space',
};

function normKey(k: string): string {
  if (NAMED[k.toLowerCase()]) return NAMED[k.toLowerCase()];
  if (/^f\d{1,2}$/i.test(k)) return k.toUpperCase();
  if (k.length === 1) return k.toLowerCase();
  return k;
}

/** "cmd+shift+?" → { mod, shift, key: '/' }. Throws on an empty or modifier-only chord. */
export function parseChord(s: string): Chord {
  const c: Chord = { mod: false, ctrl: false, alt: false, shift: false, meta: false, key: '' };
  const parts = s.trim() === '+' ? ['+'] : s.split(/\+(?!$)/).map((p) => p.trim()).filter(Boolean);
  for (const raw of parts) {
    const m = ALIAS[raw.toLowerCase()] ?? (MODS as readonly string[]).find((x) => x.toLowerCase() === raw.toLowerCase());
    if (m) { c[m.toLowerCase() as 'mod'] = true; continue; }
    if (c.key) throw new Error(`Two keys in "${s}"`);
    if (SHIFTED[raw]) { c.shift = true; c.key = SHIFTED[raw]; } else c.key = normKey(raw);
  }
  if (!c.key) throw new Error(`No key in "${s}"`);
  return c;
}

export function chordToString(c: Chord): string {
  return [...MODS.filter((m) => c[m.toLowerCase() as 'mod']), c.key].join('+');
}
/** The one spelling of a chord, for storing and comparing. */
export const normalizeChord = (s: string): string => chordToString(parseChord(s));

/** The chord a key press makes, or null for a bare modifier. On a Mac Command is Mod; elsewhere Control is. */
export function chordFromEvent(e: KeyEventLike, mac = isMacLike()): string | null {
  if (['Shift', 'Control', 'Alt', 'Meta', 'OS', 'CapsLock', 'Dead'].includes(e.key)) return null;
  let key: string;
  const code = e.code ?? '';
  if (/^Key[A-Z]$/.test(code)) key = code.slice(3).toLowerCase();
  else if (/^Digit\d$/.test(code)) key = code.slice(5);
  else if (CODE[code]) key = CODE[code];
  else key = SHIFTED[e.key] ?? normKey(e.key);
  const c: Chord = {
    mod: mac ? e.metaKey : e.ctrlKey,
    ctrl: mac ? e.ctrlKey : false,
    alt: e.altKey, shift: e.shiftKey || !!SHIFTED[e.key] && !code,
    meta: mac ? false : e.metaKey,
    key,
  };
  return chordToString(c);
}

export const chordMatches = (e: KeyEventLike, chord: string, mac = isMacLike()): boolean => {
  try { return chordFromEvent(e, mac) === normalizeChord(chord); } catch { return false; }
};

const MAC_GLYPH: Record<string, string> = { Mod: '⌘', Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Meta: '⌘' };
const PC_NAME: Record<string, string> = { Mod: 'Ctrl', Ctrl: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Meta: 'Win' };
const KEY_NAME: Record<string, [string, string]> = {
  Escape: ['esc', 'Esc'], Enter: ['↩', 'Enter'], Space: ['Space', 'Space'], Tab: ['⇥', 'Tab'], Backspace: ['⌫', 'Backspace'],
  Delete: ['⌦', 'Del'], ArrowUp: ['↑', '↑'], ArrowDown: ['↓', '↓'], ArrowLeft: ['←', '←'], ArrowRight: ['→', '→'],
};
/** The caps to draw for a chord: ['⌘', '⇧', 'K'] on a Mac, ['Ctrl', 'Shift', 'K'] elsewhere. "?" shows as itself. */
export function chordParts(s: string, mac = isMacLike()): string[] {
  let c: Chord;
  try { c = parseChord(s); } catch { return [s]; }
  const mods = MODS.filter((m) => c[m.toLowerCase() as 'mod']);
  const shownShift = c.shift && c.key === '/' ? ['?'] : null;
  const keyText = shownShift ? shownShift[0] : KEY_NAME[c.key]?.[mac ? 0 : 1] ?? (c.key.length === 1 ? c.key.toUpperCase() : c.key);
  return [...mods.filter((m) => !(shownShift && m === 'Shift')).map((m) => (mac ? MAC_GLYPH[m] : PC_NAME[m])), keyText];
}
export const formatChord = (s: string, mac = isMacLike()): string => chordParts(s, mac).join(mac ? '' : '+');
