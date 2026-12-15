// PaneTools (new in maia-ui): zoom maths, and the names and state a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { CollapseCard, FloatingBar, NOTE_TAGS, NoteField, PickBar, pickAction, SlideDeck, addPhrase, defaultZoom, deckKey, fitScale, fitZoom, PaneOverlay, ZoomControl, ThumbStage, DeviceFrame, DEVICES, deviceFromText, frameScale, Filmstrip, ThumbCard, ThumbRail, ThumbRailItem, ThumbTile, ZOOM_MAX, ZOOM_MIN, clampZoom, stepZoom, wheelZoom, zoomLabel } from '../src/components/PaneTools';

describe('zoom maths', () => {
  test('clamps and rounds', () => {
    expect(clampZoom(9)).toBe(ZOOM_MAX);
    expect(clampZoom(0.1)).toBe(ZOOM_MIN);
    expect(clampZoom(Number.NaN)).toBe(1);
    expect(clampZoom(1.2345)).toBe(1.23);
  });
  test('steps through presets', () => {
    expect(stepZoom(1, 1)).toBe(1.1);
    expect(stepZoom(1, -1)).toBe(0.9);
    expect(stepZoom(ZOOM_MAX, 1)).toBe(ZOOM_MAX);
    expect(stepZoom(1.13, 1)).toBe(1.25);
  });
  test('a pinch zooms in on a negative delta and out on a positive one', () => {
    expect(wheelZoom(1, -10)).toBeGreaterThan(1);
    expect(wheelZoom(1, 10)).toBeLessThan(1);
    expect(wheelZoom(1, -100000)).toBeLessThanOrEqual(ZOOM_MAX);
    expect(zoomLabel(1.25)).toBe('125%');
  });
});

describe('fit and default zoom', () => {
  test('fit zoom fills the room, kept in range', () => {
    expect(fitZoom(800, 1600)).toBe(2);
    expect(fitZoom(2000, 1000)).toBe(0.5);
    expect(fitZoom(100, 5000)).toBe(ZOOM_MAX);
    expect(fitZoom(0, 1000)).toBe(1);
  });
  test('a bigger first zoom on a bigger pane', () => {
    expect(defaultZoom(1000)).toBe(1);
    expect(defaultZoom(1600)).toBe(1.25);
    expect(defaultZoom(2400)).toBe(1.5);
  });
  test('ZoomControl shows Fit Width and Fit Height when asked', () => {
    const h = renderToStaticMarkup(<ZoomControl zoom={1.25} onZoom={() => {}} onFitWidth={() => {}} onFitHeight={() => {}} />);
    expect(h).toContain('Fit Width');
    expect(h).toContain('Fit Height');
  });
});

describe('PaneTools markup', () => {
  test('ZoomControl names its buttons and disables Fit at fit', () => {
    const h = renderToStaticMarkup(<ZoomControl zoom={1} onZoom={() => {}} />);
    expect(h).toContain('aria-label="Zoom out"');
    expect(h).toContain('aria-label="Zoom in"');
    expect(h).toContain('100%');
    expect(h).toMatch(/disabled[^>]*>Fit/);
  });
  test('CollapseCard is a button with aria-expanded and a hidden body when folded', () => {
    const h = renderToStaticMarkup(<CollapseCard title="A · Quiet" open={false} onOpen={() => {}} marks={{ picked: true }}>body</CollapseCard>);
    expect(h).toContain('aria-expanded="false"');
    expect(h).toContain('data-picked=""');
    expect(h).toMatch(/collapse-card-body"[^>]*hidden/);
  });
  test('FloatingBar is a labelled toolbar', () => {
    expect(renderToStaticMarkup(<FloatingBar label="Your picks">x</FloatingBar>)).toContain('role="toolbar" aria-label="Your picks"');
  });
  test('PaneOverlay renders nothing closed, and a modal dialog with steps open', () => {
    expect(renderToStaticMarkup(<PaneOverlay open={false} title="A" onClose={() => {}}>x</PaneOverlay>)).toBe('');
    const h = renderToStaticMarkup(<PaneOverlay open title="A · Quiet" onClose={() => {}} onNext={() => {}} position="1 of 3" zoom={1.5}>x</PaneOverlay>);
    expect(h).toContain('role="dialog"');
    expect(h).toContain('aria-modal="true"');
    expect(h).toContain('aria-label="Next"');
    expect(h).toContain('--pane-zoom:1.5');
  });
});

describe('control size token', () => {
  test('a bigger default scale, a 36 px tap floor, scoped to the pane chrome', () => {
    const css = readFileSync(new URL('../src/styles/pane-tools.css', import.meta.url), 'utf8');
    expect(css).toMatch(/--pane-control-scale:\s*1\.3/);
    expect(css).toMatch(/--pane-tap:\s*36px/);
    expect(css).toContain('.pane-scaled');
    expect(css).toContain('min-height: var(--pane-tap)');
  });
});

describe('SlideDeck', () => {
  test('fit scales down only, and never below 0.3', () => {
    expect(fitScale(500, 1000)).toBe(1);
    expect(fitScale(2000, 1000)).toBe(0.5);
    expect(fitScale(100000, 1000)).toBe(0.3);
    expect(fitScale(0, 1000)).toBe(1);
  });
  test('keys step, jump, exit, and ignore the rest', () => {
    expect(deckKey('ArrowRight', 0, 3)).toBe(1);
    expect(deckKey('ArrowRight', 2, 3)).toBe(2);
    expect(deckKey('ArrowLeft', 0, 3)).toBe(0);
    expect(deckKey('End', 0, 3)).toBe(2);
    expect(deckKey('Home', 2, 3)).toBe(0);
    expect(deckKey('Escape', 1, 3)).toBe('exit');
    expect(deckKey('x', 1, 3)).toBeNull();
  });
  test('markup: a modal dialog, count, progress meter and a notes slot', () => {
    const slides = [{ id: 'a', title: 'One', content: <p>1</p>, notes: <i>note</i> }, { id: 'b', title: 'Two', content: <p>2</p> }];
    const h = renderToStaticMarkup(<SlideDeck label="Deck" slides={slides} index={0} onIndex={() => {}} onExit={() => {}} />);
    expect(h).toContain('aria-modal="true"');
    expect(h).toContain('1 / 2');
    expect(h).toContain('aria-label="Next slide"');
    expect(h).toContain('role="meter"');
    expect(h).toContain('Slide Note');
    expect(h).toMatch(/aria-label="Previous slide"[^>]*disabled/);
  });
});

describe('NoteField', () => {
  test('a tag adds its words to the note, once', () => {
    expect(addPhrase('', 'bigger')).toBe('bigger');
    expect(addPhrase('B, but warmer', 'calmer')).toBe('B, but warmer, calmer');
    expect(addPhrase('Keep the glow.', 'smaller')).toBe('Keep the glow. smaller');
    expect(addPhrase('bigger', 'bigger')).toBe('bigger');
    expect(NOTE_TAGS).toContain('more colour');
  });
  test('a labelled textarea with quick tags', () => {
    const h = renderToStaticMarkup(<NoteField label="Note" value="x" onChange={() => {}} tags={NOTE_TAGS} rows={5} />);
    expect(h).toContain('<textarea');
    expect(h).toContain('rows="5"');
    expect(h).toContain('>Note</label>');
    expect(h).toContain('>calmer</button>');
  });
  test('expand on focus starts one line tall', () => {
    expect(renderToStaticMarkup(<NoteField label="Note" value="" onChange={() => {}} expandOnFocus />)).toContain('rows="1"');
  });
});

describe('PickBar', () => {
  const v = [{ id: 'A', name: 'One' }, { id: 'B', name: 'Two' }, { id: 'C', name: 'Three' }];
  const base = { label: 'Your picks', variants: v, onToggle: () => {}, onDefault: () => {}, onSend: () => {} };
  test('the one button says what a click does, or what is missing', () => {
    expect(pickAction([], undefined, '')).toEqual({ kind: 'none', label: 'Pick a Variant or Write a Note', disabled: true, picks: [] });
    expect(pickAction([], undefined, '   ')).toMatchObject({ kind: 'none', disabled: true });
    expect(pickAction([], undefined, 'too busy')).toEqual({ kind: 'feedback', label: 'Send Feedback', disabled: false, picks: [] });
    expect(pickAction([], 'B', '')).toEqual({ kind: 'pick', label: 'Pick B and Send', disabled: false, picks: ['B'] });
    expect(pickAction(['C'], 'B', 'x')).toEqual({ kind: 'pick', label: 'Pick C and Send', disabled: false, picks: ['C'] });
    expect(pickAction(['A', 'C'], undefined, '')).toEqual({ kind: 'picks', label: 'Send 2 Picks', disabled: false, picks: ['A', 'C'] });
  });
  test('chips show picked state; Default only when more than one is picked; one primary button', () => {
    const none = renderToStaticMarkup(<PickBar {...base} chosen={[]} def="" />);
    expect(none).not.toContain('Default');
    expect(none).toContain('Pick a Variant or Write a Note');
    expect(none).toMatch(/hero-cta[^>]*disabled/);
    const one = renderToStaticMarkup(<PickBar {...base} chosen={['B']} def="B" />);
    expect(one).toContain('aria-pressed="true"');
    expect(one).toContain('Pick B and Send');
    expect(one).not.toContain('radiogroup');
    const two = renderToStaticMarkup(<PickBar {...base} chosen={['B', 'C']} def="B" />);
    expect(two).toContain('aria-label="Default"');
    expect(two).toContain('Send 2 Picks');
  });
  test('one slim row: the note sits behind a toggle that shows whether there is one; ⋯ shows only with secondary actions; a note alone enables Send Feedback', () => {
    const h = renderToStaticMarkup(<PickBar {...base} chosen={[]} def="" note="warmer" onNote={() => {}} overflow={<button>Focus</button>} current="A" />);
    expect(h).toContain('pick-bar-sheet');
    expect(h).toContain('Note ●');
    expect(h).not.toContain('<textarea');
    expect(h).toContain('aria-label="More"');
    expect(h).toContain('data-current');
    expect(h).toContain('Pick A and Send');
    expect(renderToStaticMarkup(<PickBar {...base} chosen={[]} def="" onNote={() => {}} />)).toContain('Add a Note');
    const fb = renderToStaticMarkup(<PickBar {...base} chosen={[]} def="" note="warmer" onNote={() => {}} />);
    expect(fb).toContain('Send Feedback');
    const bare = renderToStaticMarkup(<PickBar {...base} chosen={['A']} def="A" showNote={false} />);
    expect(bare).not.toContain('Add a Note');
    expect(bare).toContain('Pick A and Send');
    expect(renderToStaticMarkup(<PickBar {...base} chosen={[]} def="" />)).not.toContain('aria-label="More"');
  });

});

describe('narrow pane tools', () => {
  test('compact ZoomControl keeps − % + and moves Fit and the fit buttons behind one menu button', () => {
    const h = renderToStaticMarkup(<ZoomControl zoom={1} onZoom={() => {}} onFitWidth={() => {}} onFitHeight={() => {}} compact />);
    expect(h).toContain('Zoom out');
    expect(h).toContain('aria-label="Zoom options"');
    expect(h).not.toContain('Fit Width');
    const full = renderToStaticMarkup(<ZoomControl zoom={1} onZoom={() => {}} onFitWidth={() => {}} onFitHeight={() => {}} />);
    expect(full).toContain('Fit Width');
    expect(full).not.toContain('Zoom options');
  });
  test('the stylesheet respects a host bottom inset and stacks the pick bar on a phone', async () => {
    const css = await Bun.file(new URL('../src/styles/pane-tools.css', import.meta.url)).text();
    expect(css).toContain('--host-bottom-inset');
    expect(css).toContain('env(safe-area-inset-bottom');
    expect(css).toMatch(/max-width: 640px[\s\S]*pick-bar-notes \{ flex-direction: column/);
    expect(css).toContain('.kbd-hint');
  });
});

describe('thumbnail cards', () => {
  test('a card is a link with href and a button without; selected rings and marks aria-current', () => {
    const a = renderToStaticMarkup(<ThumbCard href="/p/x/" thumb={<ThumbTile hue={200}>S</ThumbTile>} title="Sites" meta="starfield · layout" badge={<b>Waiting</b>} tags={<i>tag</i>} selected />);
    expect(a).toMatch(/^<a /);
    expect(a).toContain('aria-current="true"');
    expect(a).toContain('data-on="true"');
    expect(a).toContain('--thumb-hue:200');
    expect(a).toContain('Waiting');
    const b = renderToStaticMarkup(<ThumbCard thumb={null} title="Sites" />);
    expect(b).toMatch(/^<button type="button"/);
    expect(b).not.toContain('aria-current');
  });
  test('the slim rail: an expand button, items, a footer', () => {
    const h = renderToStaticMarkup(<ThumbRail onExpand={() => {}} footer={<span>foot</span>}><ThumbRailItem label="Sites, Waiting" selected onClick={() => {}}>S</ThumbRailItem></ThumbRail>);
    expect(h).toContain('aria-label="Expand the list"');
    expect(h).toContain('aria-label="Sites, Waiting"');
    expect(h).toContain('foot');
  });
});

describe('Filmstrip', () => {
  const items = [{ id: 'o', label: 'Overview' }, { id: 'a', label: 'A', mark: <b>✓</b> }, { id: 'b', label: 'B' }];
  test('says where you are, marks the current slide, and shows marks', () => {
    const h = renderToStaticMarkup(<Filmstrip items={items} value="a" onChange={() => {}} />);
    expect(h).toContain('aria-label="Slides, 2 of 3"');
    expect(h.match(/aria-current="true"/g)?.length).toBe(1);
    expect(h).toContain('filmstrip-mark');
    expect(renderToStaticMarkup(<Filmstrip items={items} value="o" onChange={() => {}} orientation="horizontal" />)).toContain('data-orientation="horizontal"');
    expect(renderToStaticMarkup(<Filmstrip items={items} value="o" onChange={() => {}} orientation="grid" />)).toContain('data-orientation="grid"');
  });
});

describe('DeviceFrame', () => {
  test('reads the device from a place name; several devices in one name means it draws its own', () => {
    expect(deviceFromText('iPhone home screen')).toBe('iphone');
    expect(deviceFromText('phone remote')).toBe('iphone');
    expect(deviceFromText('iPad mini portrait 744')).toBe('ipad-744');
    expect(deviceFromText('iPad (744 wide)')).toBe('ipad-744');
    expect(deviceFromText('iPad and iPad Pro landscape 1133')).toBe('ipad-1133');
    expect(deviceFromText('iPad landscape 1024')).toBe('ipad-1024');
    expect(deviceFromText('Mac window')).toBe('mac');
    expect(deviceFromText('Mac, iPad and iPhone')).toBe('multi');
    expect(deviceFromText('ozo rail')).toBeNull();
  });
  test('scale never grows, and a frame says the place and size', () => {
    expect(frameScale(500, 1000)).toBe(0.5);
    expect(frameScale(2000, 1000)).toBe(1);
    expect(frameScale(0, 1000)).toBe(1);
    expect(DEVICES.iphone.w).toBe(390);
    expect(DEVICES['ipad-744'].w).toBe(744);
    expect(DEVICES['ipad-1024'].w).toBe(1024);
    const h = renderToStaticMarkup(<DeviceFrame device="ipad-744"><p>hi</p></DeviceFrame>);
    expect(h).toContain('iPad · 744');
    expect(h).toContain('device-screen');
    expect(h).toContain('width:744px');
    const m = renderToStaticMarkup(<DeviceFrame device="mac" title="ozo" label="Mac · ozo"><p>x</p></DeviceFrame>);
    expect(m).toContain('device-bar');
    expect(m).toContain('Mac · ozo');
    expect(renderToStaticMarkup(<DeviceFrame device="iphone"><p>x</p></DeviceFrame>)).toContain('device-island');
  });
});

describe('deck tabs, sheet and ThumbStage', () => {
  test('a deck shows its tabs row and its sheet', () => {
    const slides = [{ id: 'a', title: 'One', content: <p>1</p> }];
    const h = renderToStaticMarkup(<SlideDeck label="Deck" slides={slides} index={0} onIndex={() => {}} onExit={() => {}} tabs={<b>TABS</b>} sheet={<i>SHEET</i>} />);
    expect(h).toContain('slide-deck-tabs');
    expect(h).toContain('TABS');
    expect(h).toContain('SHEET');
  });
  test('ThumbStage lays a piece out at its width inside a clipped box', () => {
    const h = renderToStaticMarkup(<ThumbStage width={1200}><p>x</p></ThumbStage>);
    expect(h).toContain('thumb-stage');
    expect(h).toContain('width:1200px');
    expect(h).toContain('aspect-ratio');
  });
});
