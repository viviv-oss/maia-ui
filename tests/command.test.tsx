// Chords, Kbd, ShortcutRecorder, CommandPalette, ContextMenu and DockPanel: the chord maths, and the roles and names a
// keyboard or a screen reader depends on.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as keys from '../src/keys';
import * as cmd from '../src/components/Command';

// Imported from the two files (not the index) so this suite stands alone while other components change.
const ui = { ...keys, ...cmd };

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const ev = (key: string, code: string, m: Partial<{ meta: boolean; ctrl: boolean; alt: boolean; shift: boolean }> = {}) =>
  ({ key, code, metaKey: !!m.meta, ctrlKey: !!m.ctrl, altKey: !!m.alt, shiftKey: !!m.shift });

describe('chords', () => {
  test('parse and normalise: aliases, order, shifted punctuation', () => {
    expect(ui.normalizeChord('shift+cmd+k')).toBe('Mod+Shift+k');
    expect(ui.normalizeChord('?')).toBe('Shift+/');
    expect(ui.normalizeChord('Mod+Shift+.')).toBe('Mod+Shift+.');
    expect(ui.normalizeChord('ctrl+alt+esc')).toBe('Ctrl+Alt+Escape');
    expect(ui.normalizeChord('F3')).toBe('F3');
    expect(() => ui.parseChord('Shift')).toThrow();
    expect(() => ui.parseChord('a+b')).toThrow();
  });
  test('events: Mod is Command on a Mac and Control elsewhere; keys come from the physical place', () => {
    expect(ui.chordFromEvent(ev('>', 'Period', { meta: true, shift: true }), true)).toBe('Mod+Shift+.');
    expect(ui.chordFromEvent(ev('>', 'Period', { ctrl: true, shift: true }), false)).toBe('Mod+Shift+.');
    expect(ui.chordFromEvent(ev('>', 'Period', { ctrl: true, shift: true }), true)).toBe('Ctrl+Shift+.');
    expect(ui.chordFromEvent(ev('å', 'KeyA', { alt: true }), true)).toBe('Alt+a');
    expect(ui.chordFromEvent(ev('?', 'Slash', { shift: true }), true)).toBe('Shift+/');
    expect(ui.chordFromEvent(ev('Shift', 'ShiftLeft', { shift: true }), true)).toBeNull();
    expect(ui.chordMatches(ev('k', 'KeyK', { meta: true }), 'cmd+k', true)).toBe(true);
    expect(ui.chordMatches(ev('k', 'KeyK', { meta: true, shift: true }), 'cmd+k', true)).toBe(false);
  });
  test('parts: glyphs on a Mac, names elsewhere, "?" as itself', () => {
    expect(ui.chordParts('Mod+Shift+.', true)).toEqual(['⌘', '⇧', '.']);
    expect(ui.chordParts('Mod+Shift+.', false)).toEqual(['Ctrl', 'Shift', '.']);
    expect(ui.chordParts('Shift+/', true)).toEqual(['?']);
    expect(ui.formatChord('Mod+k', false)).toBe('Ctrl+K');
    expect(ui.formatChord('Escape', true)).toBe('esc');
  });
});

describe('Kbd and ShortcutRecorder', () => {
  test('Kbd draws one keycap per part and names the chord', () => {
    const out = html(<ui.Kbd chord="Mod+Shift+." mac />);
    expect(out.match(/class="keycap"/g)?.length).toBe(3);
    expect(out).toContain('aria-label="⌘ ⇧ ."');
  });
  test('ShortcutRecorder is a button that says its value, with Reset when it differs from the default', () => {
    const out = html(<ui.ShortcutRecorder label="Performance HUD" value="Mod+j" defaultValue="Mod+Shift+." onChange={noop} mac />);
    expect(out).toContain('aria-label="Performance HUD: ⌘ J"');
    expect(out).toContain('Reset');
    expect(html(<ui.ShortcutRecorder label="X" value={null} onChange={noop} />)).toContain('Not set');
  });
});

describe('CommandPalette', () => {
  test('closed renders nothing; open is a dialog with a combobox and options, the first active', () => {
    expect(html(<ui.CommandPalette open={false} onClose={noop} items={[]} query="" onQuery={noop} onRun={noop} />)).toBe('');
    const out = html(<ui.CommandPalette open onClose={noop} query="hu" onQuery={noop} onRun={noop} mac
      items={[{ id: 'a', label: 'Performance HUD', chord: 'Mod+Shift+.', group: 'View' }, { id: 'b', label: 'Hush', disabled: true }]} />);
    expect(out).toContain('role="dialog"');
    expect(out).toContain('role="combobox"');
    expect(out.match(/role="option"/g)?.length).toBe(2);
    expect(out.match(/aria-selected="true"/g)?.length).toBe(1);
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('⌘ ⇧ .');
  });
  test('an empty list says so', () => {
    expect(html(<ui.CommandPalette open onClose={noop} items={[]} query="zz" onQuery={noop} onRun={noop} />)).toContain('Nothing matches.');
  });
});

describe('ContextMenu', () => {
  test('a menu of sections with headings, separators, checks and a find field', () => {
    const out = html(<ui.ContextMenu at={{ x: 10, y: 10 }} onClose={noop} title="Cutoff" find={() => []}
      sections={[{ title: 'Value', items: [{ id: 'r', label: 'Reset to default', run: noop }, { id: 'l', label: 'Lock', checked: true, run: noop }] }, { items: [{ id: 'x', label: 'Explain this knob', run: noop }] }]} />);
    expect(out).toContain('role="menu"');
    expect(out).toContain('aria-label="Cutoff"');
    expect(out.match(/role="menuitem"/g)?.length).toBe(2);
    expect(out).toContain('role="menuitemcheckbox"');
    expect(out).toContain('popover-separator');
    expect(out).toContain('aria-label="Find an action"');
  });
  test('placeMenuPoint flips above near the foot and caps height', () => {
    const low = ui.placeMenuPoint({ x: 40, y: 740 }, 240, 400, 1000, 800);
    expect(low.side).toBe('above');
    expect(low.top + Math.min(400, low.maxHeight)).toBeLessThanOrEqual(800 - 8 + 0.5);
    expect(low.maxHeight).toBeLessThanOrEqual(740 - 8);
    const high = ui.placeMenuPoint({ x: 40, y: 40 }, 240, 400, 1000, 800);
    expect(high.side).toBe('below');
    expect(high.top).toBeGreaterThanOrEqual(40);
    expect(high.maxHeight).toBeLessThanOrEqual(800 - 40 - 8);
  });
});

describe('DockPanel', () => {
  test('snapDock: corners first, then edges, else floating; edges can be turned off', () => {
    expect(ui.snapDock(0, 0, 200, 100, 1000, 800)).toBe('top-left');
    expect(ui.snapDock(790, 690, 200, 100, 1000, 800)).toBe('bottom-right');
    expect(ui.snapDock(10, 300, 200, 100, 1000, 800)).toBe('left');
    expect(ui.snapDock(400, 690, 200, 100, 1000, 800)).toBe('bottom');
    expect(ui.snapDock(400, 300, 200, 100, 1000, 800)).toBe('floating');
    expect(ui.snapDock(10, 300, 200, 100, 1000, 800, { edges: false })).toBe('floating');
  });
  test('collapsed to a tab hides the body and shows the strip; open shows the body', () => {
    const tab = html(<ui.DockPanel title="Cheat sheet" side="right" state="tab" onSide={noop} onState={noop} strip="62% · 0 xruns"><p>body</p></ui.DockPanel>);
    expect(tab).toContain('aria-expanded="false"');
    expect(tab).toContain('62% · 0 xruns');
    expect(tab).not.toContain('<p>body</p>');
    const open = html(<ui.DockPanel title="Cheat sheet" side="right" state="open" onSide={noop} onState={noop}><p>body</p></ui.DockPanel>);
    expect(open).toContain('<p>body</p>');
    expect(open).toContain('data-side="right"');
    expect(open).toContain('aria-label="Expand to full"');
  });
  test('header (pop-chrome A): Move, Size, Fold | Close as icon buttons, each named with its key; folded keeps Fold | Close', () => {
    const open = html(<ui.DockPanel title="Capture" side="bottom-right" state="open" onSide={noop} onState={noop} sides={['bottom-right', 'left']} onClose={noop}><p>body</p></ui.DockPanel>);
    const labels = [...open.matchAll(/class="dock-btn"[^>]*aria-label="([^"]+)" aria-keyshortcuts="([^"]+)"/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(labels).toEqual(['Move to left:M', 'Expand to full:F', 'Fold to strip:C', 'Close:Escape']);
    expect(open).toContain('class="dock-sep"');
    expect(open).toContain('role="tooltip"');
    expect(open).toContain('data-side="top"'); // a bottom-docked panel's tooltips open upward
    expect(open).not.toMatch(/[⇆⤢⤡▾▴×]/);
    const tab = html(<ui.DockPanel title="Capture" side="top-right" state="tab" onSide={noop} onState={noop} onClose={noop}>body</ui.DockPanel>);
    const tabLabels = [...tab.matchAll(/class="dock-btn"[^>]*aria-label="([^"]+)"/g)].map((m) => m[1]);
    expect(tabLabels).toEqual(['Unfold', 'Close']);
    expect(tab).toContain('data-side="bottom"');
    const full = html(<ui.DockPanel title="x" side="right" state="full" onSide={noop} onState={noop}>body</ui.DockPanel>);
    expect(full).toContain('aria-label="Restore size"');
    expect(full).not.toContain('aria-label="Close"');
  });
});

describe('platform', () => {
  test('isMacLike reads userAgentData.platform "macOS" (lower-case m) as a Mac', () => {
    const nav = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', { value: { userAgentData: { platform: 'macOS' }, platform: 'MacIntel', userAgent: '' }, configurable: true });
    try { expect(ui.isMacLike()).toBe(true); } finally { Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true }); }
  });
});
