// SidePanel: width limits, saved state read defensively, the grip's keys, the store and the markup.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as s from '../src/components/SidePanel';
import { DockDeck, DockWindow, PanelDock, dockDeck, DOCK_SIDES } from '../src/components/Dock';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

describe('SidePanel', () => {
  test('widths stay within the limits and 90% of the view', () => {
    expect(s.clampSideWidth(100)).toBe(s.SIDE_MIN);
    expect(s.clampSideWidth(2000)).toBe(s.SIDE_MAX);
    expect(s.clampSideWidth(400, 420)).toBe(378);
    expect(s.clampSideWidth(NaN)).toBe(s.SIDE_DEFAULT);
  });
  test('saved state read defensively', () => {
    expect(s.readSide(null)).toEqual({ open: false, width: s.SIDE_DEFAULT });
    expect(s.readSide({ open: 'yes', width: 9999 }, { open: true })).toEqual({ open: true, width: s.SIDE_MAX });
  });
  test('grip keys: Left widens (the grip is on the left edge), Shift steps 10x, Home and End', () => {
    expect(s.sideKeyWidth(300, 'ArrowLeft', false)).toBe(308);
    expect(s.sideKeyWidth(300, 'ArrowRight', true)).toBe(s.SIDE_MIN);
    expect(s.sideKeyWidth(300, 'End', false)).toBe(s.SIDE_MAX);
    expect(s.sideKeyWidth(300, 'a', false)).toBeNull();
  });
  test('the store remembers open and width per key', () => {
    const st = mem();
    const p = s.sidePanel('t.side.' + Math.random(), {}, st);
    p.toggle(); expect(p.get().open).toBe(true);
    p.set({ width: 420 }); expect(p.get().width).toBe(420);
    expect([...st.m.values()][0]).toBe('{"open":true,"width":420}');
    p.close(); expect(p.get().open).toBe(false);
  });
  test('markup: closed renders nothing; open has the grip (a separator), the title and Close', () => {
    const p = s.sidePanel('t.side.m.' + Math.random(), {}, mem());
    expect(renderToStaticMarkup(<s.SidePanel store={p} label="Pops">x</s.SidePanel>)).toBe('');
    p.open();
    const h = renderToStaticMarkup(<s.SidePanel store={p} label="Pops" tools={<b>t</b>}>body</s.SidePanel>);
    expect(h).toContain('aria-label="Pops"');
    expect(h).toContain('role="separator"');
    expect(h).toContain('aria-label="Close pops"');
    expect(h).toContain('body');
  });
  test('LauncherRow: pressed while open, keys shown, a pin only with onPin', () => {
    const h = renderToStaticMarkup(<s.LauncherList label="Pops"><s.LauncherRow title="lopol" line="Loop station" chord="Alt+l" on pinned onToggle={() => {}} onPin={() => {}} /></s.LauncherList>);
    expect(h).toContain('aria-label="Pops"');
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain('data-pinned=""');
    expect(h).toContain('aria-label="Unpin lopol"');
    expect(h).toContain('Loop station');
    expect(renderToStaticMarkup(<s.LauncherRow title="x" onToggle={() => {}} />)).not.toContain('launcher-pin');
  });
  test('CSS: the droplet grows from the strip; Reduce Motion and Performance mode make it a 120 ms fade', () => {
    const css = readFileSync(join(import.meta.dir, '../src/styles/side-panel.css'), 'utf8');
    expect(css).toContain('@keyframes side-panel-in { from { clip-path: circle(0px');
    expect(css).toContain('.side-panel[data-presence="out"] { animation: side-panel-out 240ms');
    expect(css).toContain('html[data-performance="on"] .side-panel { animation: side-panel-fade 120ms');
  });
  test('inset moves the panel in from the edge; a closed panel is not mounted', () => {
    const p = s.sidePanel('t.side.i.' + Math.random(), { open: true }, mem());
    const h = renderToStaticMarkup(<s.SidePanel store={p} label="Pops" inset={s.STRIP_WIDTH} originY={60}>x</s.SidePanel>);
    expect(h).toContain('right:60px');
    expect(h).toContain('--side-origin-y:60px');
    expect(h).toContain('data-presence="in"');
  });
  test('GlyphStrip: a named nav of buttons; an open one is pressed with its hue; the foot is set apart', () => {
    const h = renderToStaticMarkup(<s.GlyphStrip label="Pops"><s.GlyphStripButton icon={<i />} label="kekek" chord="Alt+k" on hue="#ff8fd6" onClick={() => {}} /><s.GlyphStripGap /><s.GlyphStripButton icon={<i />} label="Library" onClick={() => {}} /></s.GlyphStrip>);
    expect(h).toContain('<nav class="glyph-strip" aria-label="Pops">');
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain('--hue:#ff8fd6');
    expect(h).toContain('aria-label="Library"');
    expect(h).toContain('role="separator"');
  });
  test('the dock deck knows a side panel side; PanelDock is the place windows docked there show', () => {
    expect(DOCK_SIDES).toContain('panel');
    const h = renderToStaticMarkup(<DockDeck page="/t" storageKey={'t.deck.' + Math.random()}><PanelDock /><DockWindow id="a" title="a">x</DockWindow></DockDeck>);
    expect(h).toContain('dock-panel-host');
    expect(h).toContain('data-side="panel"');
    expect(typeof dockDeck).toBe('function');
  });
  test('a window that told the deck its default side opens there from a launcher', () => {
    const st = dockDeck('t.deck.def.' + Math.random(), mem());
    st.setPage('/t');
    st.item('a', { side: 'panel', state: 'open' });
    st.open('a');
    expect(st.item('a').side).toBe('panel');
    expect(st.item('a').open).toBe(true);
  });
});
