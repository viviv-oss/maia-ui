// maia-ui tests for the library's keyboard shortcuts (gallery/shortcuts.ts): each key's action, nothing while typing in a
// field (but Cmd/Ctrl+K), Escape only in full screen, the menu taking the keys while it is open.
import { describe, expect, test } from 'bun:test';
import { SHORTCUTS, isTyping, shortcutFor, type ShortcutEvent } from '../gallery/shortcuts';
import { normalizeChord } from '../src/keys';

const key = (k: string, more: Partial<ShortcutEvent> = {}): ShortcutEvent => ({ key: k, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...more });
const idle = { full: false, help: false };
const input = { tagName: 'INPUT', type: 'search' };

describe('the keys', () => {
  test('Alt+arrows step, F S A toggle, / and Cmd/Ctrl+K search, ? opens the list', () => {
    expect(shortcutFor(key('ArrowUp', { altKey: true }), idle)).toBe('prev');
    expect(shortcutFor(key('ArrowLeft', { altKey: true }), idle)).toBe('prev');
    expect(shortcutFor(key('ArrowDown', { altKey: true }), idle)).toBe('next');
    expect(shortcutFor(key('ArrowRight', { altKey: true }), idle)).toBe('next');
    expect(shortcutFor(key('f', { code: 'KeyF' }), idle)).toBe('full');
    expect(shortcutFor(key('s'), idle)).toBe('sidebar');
    expect(shortcutFor(key('a'), idle)).toBe('inspector');
    expect(shortcutFor(key('/', { code: 'Slash' }), idle)).toBe('search');
    expect(shortcutFor(key('k', { metaKey: true }), idle, true)).toBe('search');
    expect(shortcutFor(key('k', { ctrlKey: true }), idle, true)).toBe('search');
    expect(shortcutFor(key('k', { ctrlKey: true }), idle, false)).toBe('search');
    expect(shortcutFor(key('?', { shiftKey: true, code: 'Slash' }), idle)).toBe('help');
  });
  test('plain arrows, modified letters and other keys do nothing', () => {
    expect(shortcutFor(key('ArrowUp'), idle)).toBeNull();
    expect(shortcutFor(key('f', { metaKey: true }), idle, true)).toBeNull();
    expect(shortcutFor(key('ƒ', { altKey: true, code: 'KeyF' }), idle, true)).toBeNull();
    expect(shortcutFor(key('x'), idle)).toBeNull();
    expect(shortcutFor(key('Shift'), idle)).toBeNull();
  });
  test('Escape leaves full screen and does nothing otherwise', () => {
    expect(shortcutFor(key('Escape'), { full: true, help: false })).toBe('leaveFull');
    expect(shortcutFor(key('Escape'), idle)).toBeNull();
    expect(shortcutFor(key('f'), { full: true, help: false })).toBe('full');
  });
  test('with the list open only ? counts (the list takes its own Escape)', () => {
    const open = { full: false, help: true };
    expect(shortcutFor(key('?', { shiftKey: true }), open)).toBe('help');
    expect(shortcutFor(key('f'), open)).toBeNull();
    expect(shortcutFor(key('Escape'), open)).toBeNull();
  });
  test('nothing a control already used, nothing mid-composition, toggles not on a held key', () => {
    expect(shortcutFor(key('f', { defaultPrevented: true }), idle)).toBeNull();
    expect(shortcutFor(key('f', { isComposing: true }), idle)).toBeNull();
    expect(shortcutFor(key('f', { repeat: true }), idle)).toBeNull();
    expect(shortcutFor(key('ArrowDown', { altKey: true, repeat: true }), idle)).toBe('next');
  });
});

describe('typing in a field', () => {
  test('fields count as typing; checkboxes, sliders and buttons do not', () => {
    expect(isTyping(input)).toBe(true);
    expect(isTyping({ tagName: 'input' })).toBe(true);
    expect(isTyping({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTyping({ tagName: 'SELECT' })).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isTyping({ tagName: 'DIV', getAttribute: (n) => (n === 'role' ? 'combobox' : null) })).toBe(true);
    expect(isTyping({ tagName: 'INPUT', type: 'range' })).toBe(false);
    expect(isTyping({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(isTyping({ tagName: 'BUTTON' })).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
  test('the keys wait while you type, but Cmd/Ctrl+K still finds the search', () => {
    for (const k of [key('f'), key('s'), key('a'), key('/'), key('?', { shiftKey: true }), key('ArrowUp', { altKey: true })]) {
      expect(shortcutFor({ ...k, target: input }, idle), k.key).toBeNull();
    }
    expect(shortcutFor(key('Escape', { target: input }), { full: true, help: false })).toBeNull();
    expect(shortcutFor(key('k', { metaKey: true, target: input }), idle, true)).toBe('search');
  });
});

describe('the list', () => {
  test('every chord it shows is a real chord, and each one does something', () => {
    expect(SHORTCUTS.length).toBeGreaterThanOrEqual(7);
    for (const s of SHORTCUTS) for (const c of s.chords) expect(() => normalizeChord(c), c).not.toThrow();
    expect(SHORTCUTS.flatMap((s) => s.chords)).toEqual(expect.arrayContaining(['Alt+ArrowUp', 'Alt+ArrowDown', 'f', 's', 'a', '/', 'Mod+k', 'Shift+/']));
  });
});
