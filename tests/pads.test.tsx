// NotePads, PadDock and IconSelect: the pure helpers and the markup contracts (roles, names and states).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('pad helpers', () => {
  test('the base note is the bottom-left pad and rows count up', () => {
    const n = ui.padNotes(4, 4, 36);
    expect(n).toHaveLength(16);
    expect(n.slice(0, 4)).toEqual([48, 49, 50, 51]); // top row
    expect(n.slice(12)).toEqual([36, 37, 38, 39]); // bottom row
    expect(new Set(n).size).toBe(16);
    expect(ui.padNotes(2, 3, 60)).toEqual([63, 64, 65, 60, 61, 62]);
  });

  test('computer keys run 1234 / QWER / ASDF / ZXCV and are case-blind', () => {
    expect(ui.PAD_KEYS_4X4).toBe('1234qwerasdfzxcv');
    expect(ui.padKeyIndex(ui.PAD_KEYS_4X4, '1')).toBe(0);
    expect(ui.padKeyIndex(ui.PAD_KEYS_4X4, 'Z')).toBe(12);
    expect(ui.padKeyIndex(ui.PAD_KEYS_4X4, 'v')).toBe(15);
    expect(ui.padKeyIndex(ui.PAD_KEYS_4X4, 'Enter')).toBe(-1);
    expect(ui.padKeyIndex(ui.PAD_KEYS_4X4, 'p')).toBe(-1);
  });

  test('velocity: pressure when a pen or screen reports it, position for a mouse, always 0.05 to 1', () => {
    expect(ui.padVelocity('pen', 0.9, 0)).toBe(0.9);
    expect(ui.padVelocity('touch', 0.3, 1)).toBe(0.3);
    expect(ui.padVelocity('touch', 0, 0.5)).toBe(0.65); // no pressure reported: position
    expect(ui.padVelocity('mouse', 0.5, 0)).toBe(0.3);
    expect(ui.padVelocity('mouse', 0.5, 1)).toBe(1);
    expect(ui.padVelocity('mouse', 0.5, 5)).toBe(1);
    expect(ui.padVelocity('pen', 0.001, 0)).toBe(0.05);
    expect(ui.padVelocity('mouse', 0.5, 0.2)).toBeLessThan(ui.padVelocity('mouse', 0.5, 0.8));
  });

  test('dropping a panel: the right third is right, else the top or bottom half', () => {
    expect(ui.dockAt(900, 10, 1000, 600)).toBe('right');
    expect(ui.dockAt(100, 100, 1000, 600)).toBe('above');
    expect(ui.dockAt(100, 500, 1000, 600)).toBe('below');
    expect(ui.dockAt(0, 0, 0, 0)).toBe('below');
    expect(ui.isPadPosition('above')).toBe(true);
    expect(ui.isPadPosition('left')).toBe(false);
  });

  test('note names follow Live: 60 is C3 and 36 is C1', () => {
    expect(ui.padNoteName(36)).toBe('C1');
    expect(ui.padNoteName(60)).toBe('C3');
    expect(ui.padNoteName(49)).toBe('C♯2');
  });
});

describe('NotePads', () => {
  test('is a labelled group of 16 buttons, held ones pressed, key hints and names shown', () => {
    const out = html(<ui.NotePads label="Drum pads" held={new Set([36, 38])} keys={ui.PAD_KEYS_4X4} names={(n) => (n === 36 ? 'kick' : undefined)} />);
    expect(out).toContain('role="group"');
    expect(out).toContain('aria-label="Drum pads"');
    expect(out.match(/class="np"/g)?.length).toBe(16);
    expect(out.match(/aria-pressed="true"/g)?.length).toBe(2);
    expect(out).toContain('aria-label="kick, C1, key Z"');
    expect(out).toContain('<kbd>Z</kbd>');
    expect(out).toContain('--np-cols:4');
  });

  test('no key map: no key hints', () => {
    expect(html(<ui.NotePads held={new Set()} />)).not.toContain('<kbd>');
  });

  test('other sizes and base notes', () => {
    const out = html(<ui.NotePads rows={2} cols={4} base={48} held={new Set()} />);
    expect(out.match(/class="np"/g)?.length).toBe(8);
    expect(out).toContain('data-note="48"');
    expect(out).toContain('data-note="55"');
  });
});

describe('PadDock', () => {
  const dock = (position: ui.PadPosition, collapsed: boolean) =>
    html(<ui.PadDock position={position} onPosition={noop} collapsed={collapsed} onCollapsed={noop} pads={<p>the pads</p>}><p>the keys</p></ui.PadDock>);

  test('open: a titled section with a position choice (one checked), a drag grip and Hide', () => {
    const out = dock('right', false);
    expect(out).toContain('data-position="right"');
    expect(out).toContain('<section');
    expect(out.match(/role="radio"/g)?.length).toBe(3);
    expect(out.match(/aria-checked="true"/g)?.length).toBe(1);
    expect(out).toContain('Move Pads');
    expect(out).toContain('aria-expanded="true"');
    expect(out).toContain('the pads');
    expect(out).toContain('the keys');
  });

  test('collapsed: only a slim handle that reopens it; the pads are not rendered', () => {
    const out = dock('below', true);
    expect(out).toContain('data-collapsed');
    expect(out).toContain('class="np-handle"');
    expect(out).toContain('aria-expanded="false"');
    expect(out).not.toContain('the pads');
    expect(out).toContain('the keys');
  });
});

describe('IconSelect', () => {
  const opts: ui.IconOption[] = [
    { value: 'a', label: 'wawaw', kind: 'Subtractive synth', icon: <i>A</i> },
    { value: 'b', label: 'pipip', kind: 'Chiptune tracker', icon: <i>B</i> },
    { value: 'c', label: 'tumut', kind: 'Drum machine', icon: <i>C</i> },
  ];

  test('filter: starts-with first, then label, kind or value contains; empty query keeps all', () => {
    expect(ui.filterIconOptions(opts, '').map((o) => o.value)).toEqual(['a', 'b', 'c']);
    expect(ui.filterIconOptions(opts, 'pi').map((o) => o.value)).toEqual(['b']);
    expect(ui.filterIconOptions(opts, 'SYNTH').map((o) => o.value)).toEqual(['a']);
    expect(ui.filterIconOptions(opts, 'tum').map((o) => o.value)).toEqual(['c']);
    expect(ui.filterIconOptions(opts, 'p').map((o) => o.value)).toEqual(['b']);
    expect(ui.filterIconOptions(opts, 'zzz')).toEqual([]);
  });

  test('the trigger names the field, shows the icon, name and kind, and is a listbox popup button', () => {
    const out = html(<ui.IconSelect label="Instrument" value="b" options={opts} onChange={noop} preview={(o) => <span>preview of {o.label}</span>} />);
    expect(out).toContain('aria-haspopup="listbox"');
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain('aria-labelledby=');
    expect(out).toContain('pipip');
    expect(out).toContain('Chiptune tracker');
    expect(out).toContain('<i>B</i>');
    expect(out).not.toContain('role="listbox"'); // closed: the list and its preview are not drawn
  });

  test('with no match for the value it shows the placeholder', () => {
    expect(html(<ui.IconSelect label="Instrument" value="" options={opts} onChange={noop} placeholder="Pick one" />)).toContain('Pick one');
  });
});

describe('TryBar and Collapsible', () => {
  test('TryBar: nothing while nothing is tried; else a named group with Use This, Cancel and a fold button', () => {
    expect(html(<ui.TryBar trying={null} onUse={noop} onCancel={noop} />)).toBe('');
    const out = html(<ui.TryBar trying="Gruvbox Dark" label="Theme" onUse={noop} onCancel={noop} />);
    expect(out).toContain('role="group"');
    expect(out).toContain('Theme: trying Gruvbox Dark');
    expect(out).toContain('>Use This<');
    expect(out).toContain('>Cancel<');
    expect(out).toContain('aria-label="Fold this bar"');
  });

  test('Collapsible can be controlled', () => {
    const open = html(<ui.Collapsible title="Theme" open onOpenChange={noop}><p>list</p></ui.Collapsible>);
    expect(open).toContain('aria-expanded="true"');
    expect(open).toContain('list');
    const shut = html(<ui.Collapsible title="Theme" open={false} defaultOpen onOpenChange={noop}><p>list</p></ui.Collapsible>);
    expect(shut).toContain('aria-expanded="false"');
  });
});

describe('play surface and FullscreenStage', () => {
  test('keys and pads carry the play-surface class; the CSS turns off selection, callout and touch gestures', () => {
    expect(html(<ui.ScaleKeys low={48} high={60} held={new Set()} />)).toContain('play-surface');
    expect(html(<ui.NotePads held={new Set()} />)).toContain('play-surface');
    expect(ui.PLAY_SURFACE).toBe('play-surface');
    const css = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/styles/stage.css'), 'utf8');
    for (const p of ['-webkit-user-select: none', 'user-select: none', '-webkit-touch-callout: none', 'touch-action: none']) expect(css).toContain(p);
  });

  test('FullscreenStage draws nothing when off; on, it is a modal with Exit and (with controls) a Controls button', () => {
    expect(html(<ui.FullscreenStage active={false} onExit={noop}><p>keys</p></ui.FullscreenStage>)).toBe('');
    const out = html(<ui.FullscreenStage active onExit={noop} controls={<p>presets</p>}><p>keys</p></ui.FullscreenStage>);
    expect(out).toContain('role="dialog"');
    expect(out).toContain('aria-modal="true"');
    expect(out).toContain('Exit full screen');
    expect(out).toContain('Controls');
    expect(out).toContain('keys');
    expect(out).not.toContain('presets'); // popped down only on request
    expect(html(<ui.FullscreenStage active onExit={noop}><p>keys</p></ui.FullscreenStage>)).not.toContain('Controls');
  });
});
