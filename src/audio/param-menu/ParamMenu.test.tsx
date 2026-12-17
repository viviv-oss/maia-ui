// ParamMenu: the standard items and what they do, when typing is offered, the menu keys and presses, the one open menu
// and its host, and that the controls take the right-click only with a host mounted.
import { afterEach, describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const noop = () => {};
const target = (extra: Partial<ui.ParamTarget> = {}): ui.ParamTarget & { set: number[]; gestures: string[] } => {
  const set: number[] = [], gestures: string[] = [];
  return { label: 'Cutoff', value: 40, min: 0, max: 100, step: 1, display: '40 %', defaultValue: 50, onChange: (v) => set.push(v), onGesture: (p) => gestures.push(p), set, gestures, ...extra };
};
const items = (s: readonly ui.ContextMenuSection[]) => s.flatMap((x) => x.items);
const ids = (s: readonly ui.ContextMenuSection[]) => items(s).map((i) => i.id);

afterEach(() => ui.clearCopiedParamValue());

describe('paramTypable', () => {
  test('the shown number is the value, to the precision shown', () => {
    expect(ui.paramTypable('40 %', 40)).toBe(true);
    expect(ui.paramTypable('1.2 kHz', 1234)).toBe(true);
    expect(ui.paramTypable('1.2 kHz', 1300)).toBe(false);
    expect(ui.paramTypable('-3,5 dB', -3.5)).toBe(true);
    expect(ui.paramTypable('+6.0 dB', 6.04)).toBe(true);
  });
  test('words with no number count; a number that is not the value does not', () => {
    expect(ui.paramTypable('off', 0)).toBe(true);
    expect(ui.paramTypable(undefined, 3)).toBe(true);
    expect(ui.paramTypable('500 Hz', 0.25)).toBe(false);
    expect(ui.paramTypable('1:4', 4)).toBe(false);
  });
});

describe('paramMenuSections', () => {
  test('Reset to Default, Type a Value…, then Copy Value and Paste Value, in Title Case', () => {
    const s = ui.paramMenuSections(target(), { copied: null, copy: noop, type: noop });
    expect(items(s).map((i) => i.label)).toEqual(['Reset to Default', 'Type a Value…', 'Copy Value', 'Paste Value']);
    expect(s).toHaveLength(2);
    expect(items(s).find((i) => i.id === 'param-paste')!.disabled).toBe(true);
  });
  test('reset is one gesture to the default, greyed when already there', () => {
    const t = target();
    items(ui.paramMenuSections(t, { copied: null, copy: noop, type: noop })).find((i) => i.id === 'param-reset')!.run();
    expect(t.set).toEqual([50]);
    expect(t.gestures).toEqual(['start', 'end']);
    expect(items(ui.paramMenuSections(target({ value: 50 }), { copied: null, copy: noop, type: noop })).find((i) => i.id === 'param-reset')!.disabled).toBe(true);
    expect(ids(ui.paramMenuSections(target({ defaultValue: undefined }), { copied: null, copy: noop, type: noop }))).not.toContain('param-reset');
  });
  test('copy holds the value; paste puts it in range and on the step', () => {
    const t = target();
    let held: [number, string] | null = null;
    items(ui.paramMenuSections(t, { copied: null, copy: (v, s) => { held = [v, s]; }, type: noop })).find((i) => i.id === 'param-copy')!.run();
    expect(held!).toEqual([40, '40 %']);
    const into = target({ max: 30 });
    const paste = items(ui.paramMenuSections(into, { copied: 77.4, copy: noop, type: noop })).find((i) => i.id === 'param-paste')!;
    expect(paste.disabled).toBe(false);
    expect(paste.sub).toBe('30');
    paste.run();
    expect(into.set).toEqual([30]);
  });
  test('the default copy keeps the value for every control in the page', () => {
    items(ui.paramMenuSections(target({ value: 12 }))).find((i) => i.id === 'param-copy')!.run();
    expect(ui.copiedParamValue()).toBe(12);
    expect(items(ui.paramMenuSections(target())).find((i) => i.id === 'param-paste')!.disabled).toBe(false);
  });
  test('typing only where it lands right, or with a reader', () => {
    expect(ids(ui.paramMenuSections(target({ display: '500 Hz', value: 0.25 }), { copied: null, copy: noop, type: noop }))).not.toContain('param-type');
    expect(ids(ui.paramMenuSections(target({ display: '500 Hz', value: 0.25, parse: () => 0.5 }), { copied: null, copy: noop, type: noop }))).toContain('param-type');
    let asked = 0;
    items(ui.paramMenuSections(target(), { copied: null, copy: noop, type: () => { asked++; } })).find((i) => i.id === 'param-type')!.run();
    expect(asked).toBe(1);
  });
  test('a disabled control only copies; the page\'s sections come last', () => {
    const extra = [{ title: 'Macro', items: [{ id: 'm1', label: 'Assign to Macro 1', run: noop }] }];
    expect(ids(ui.paramMenuSections(target({ disabled: true, menu: extra }), { copied: 3, copy: noop, type: noop }))).toEqual(['param-copy', 'm1']);
    const s = ui.paramMenuSections(target({ menu: extra }), { copied: null, copy: noop, type: noop });
    expect(s[s.length - 1]!.title).toBe('Macro');
  });
  test('a menu edit that changes nothing sends nothing', () => {
    const t = target({ value: 50 });
    ui.paramApply(t, 50.2);
    expect(t.set).toEqual([]);
    expect(t.gestures).toEqual([]);
  });
});

describe('keys and presses', () => {
  test('the context-menu key and Shift+F10 open it', () => {
    expect(ui.isMenuKey({ key: 'ContextMenu', shiftKey: false })).toBe(true);
    expect(ui.isMenuKey({ key: 'F10', shiftKey: true })).toBe(true);
    expect(ui.isMenuKey({ key: 'F10', shiftKey: false })).toBe(false);
    expect(ui.isMenuKey({ key: 'Enter', shiftKey: false })).toBe(false);
  });
  test('the right button, and Ctrl-click on a Mac, are menu presses, not drags', () => {
    expect(ui.isMenuPress({ button: 2, ctrlKey: false }, false)).toBe(true);
    expect(ui.isMenuPress({ button: 0, ctrlKey: true }, true)).toBe(true);
    expect(ui.isMenuPress({ button: 0, ctrlKey: true }, false)).toBe(false);
    expect(ui.isMenuPress({ button: 0, ctrlKey: false }, true)).toBe(false);
  });
  test('a keyboard menu sits under the control\'s middle', () => {
    expect(ui.menuPointFor({ left: 10, bottom: 50, width: 40 })).toEqual({ x: 30, y: 54 });
  });
});

describe('the one open menu', () => {
  test('without a host nothing opens, so the browser keeps its menu', () => {
    expect(ui.contextMenuHosted()).toBe(false);
    expect(ui.openContextMenu({ at: { x: 1, y: 1 }, sections: [] })).toBe(false);
    expect(ui.openParamMenu(target(), { x: 1, y: 1 })).toBe(false);
    expect(ui.openContextMenuNow()).toBeNull();
  });
  test('the host draws nothing until a menu opens', () => {
    expect(renderToStaticMarkup(<ui.ContextMenuHost />)).toBe('');
  });
  test('an asked-for menu is answered once at the document, and only for the event that asked', () => {
    const ev = new Event('contextmenu'), other = new Event('contextmenu');
    ui.askParamMenu(ev, target(), { x: 4, y: 4 });
    expect(ui.answerParamMenu(other)).toBe(false);
    expect(ui.answerParamMenu(ev)).toBe(false); // no host here: nothing opens
    expect(ui.answerParamMenu(ev)).toBe(false);
    expect(ui.openContextMenuNow()).toBeNull();
  });
  test('a control with menu={false} never opens one', () => {
    expect(ui.openParamMenu(target({ menu: false }), { x: 1, y: 1 })).toBe(false);
  });
});

describe('ContextMenu checks', () => {
  test('a checked item wears a drawn check, not a text character', () => {
    const out = renderToStaticMarkup(<ui.ContextMenu at={{ x: 0, y: 0 }} onClose={noop} sections={[{ items: [{ id: 'a', label: 'Bell', checked: true, run: noop }] }]} />);
    expect(out).toContain('<svg');
    expect(out).not.toContain('✓');
  });
});
