// maia-ui tests for the routing pieces: the matrix's grid contract (one tab stop, refused cells say why, cells name
// what they hold), the send row, and the channel strip (still meter under Reduce Motion).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const rows = [{ id: 'kick', label: 'Kick', group: 'Sources' }, { id: 'pad', label: 'Pad', group: 'Sources' }, { id: 'drums', label: 'Drums', group: 'Buses' }];
const cols = [{ id: 'drums', label: 'Drums' }, { id: 'verb', label: 'Reverb' }, { id: 'master', label: 'Master' }];

describe('RoutingMatrix', () => {
  const out = html(<ui.RoutingMatrix label="Routing" rows={rows} cols={cols}
    cell={(r, c) => (r === 'kick' && c === 'drums' ? { kind: 'out' } : r === 'pad' && c === 'verb' ? { kind: 'send', level: 0.5, pre: true } : null)}
    allowed={(r, c) => (r === 'drums' && c === 'drums' ? 'a bus can’t feed itself' : true)} onToggle={noop} onMove={noop} />);
  test('is a labelled grid with one tab stop', () => {
    expect(out).toContain('role="grid"');
    expect(out).toContain('aria-label="Routing"');
    expect(out.match(/tabindex="0"/g)?.length).toBe(1);
    expect(out.match(/role="gridcell"/g)?.length).toBe(9);
  });
  test('cells name their route; sends show pre-fader and level', () => {
    expect(out).toContain('aria-label="Kick out to Drums"');
    expect(out).toContain('aria-label="Pad sends to Reverb pre-fader, 50%"');
    expect(out).toContain('--send-level:0.500');
    expect(out).toContain('aria-label="Pad to Master: not routed"');
  });
  test('refused cells are disabled with the reason as their title', () => {
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('title="a bus can’t feed itself"');
  });
});

describe('SendKnobRow', () => {
  test('a knob per send with a Pre toggle; empty says so', () => {
    const out = html(<ui.SendKnobRow label="Kick sends" min={-60} max={6} format={(v) => `${v} dB`} onChange={noop} onPre={noop}
      sends={[{ id: 'verb', label: 'Reverb', value: -12, pre: true }, { id: 'dly', label: 'Delay', value: -6, pre: false, on: false }]} />);
    expect(out).toContain('aria-label="Kick sends"');
    expect(out.match(/role="slider"/g)?.length).toBe(2);
    expect(out).toContain('aria-label="Reverb pre-fader"');
    expect(out).toContain('aria-pressed="true"');
    expect(out).toContain('data-off=""');
    expect(out).toContain('-12 dB');
    expect(html(<ui.SendKnobRow label="None" sends={[]} min={0} max={1} format={String} onChange={noop} />)).toContain('No sends');
  });
});

describe('ChannelStrip', () => {
  const props = { name: 'Kick', kind: 'Channel', fader: { value: 0.75, min: 0, max: 1, display: '-10.0 dB', onChange: noop }, pan: { value: -0.25, onChange: noop },
    mute: { on: true, onChange: noop }, solo: { on: false, onChange: noop } };
  test('meter, fader, pan, mute and solo', () => {
    const out = html(<ui.ChannelStrip {...props} level={{ rms: 0.1, peak: 0.5 }} />);
    expect(out).toContain('aria-label="Kick strip"');
    expect(out).toContain('data-orientation="vertical"');
    expect(out).toContain('aria-label="Mute Kick"');
    expect(out).toContain('L25');
    expect(out).toContain('-10.0 dB');
    // The meter and the fader have different names.
    expect(out).toContain('aria-label="Kick level"');
    expect(out).toContain('aria-label="Kick volume"');
  });
  test('Reduce Motion: a still reading instead of a moving bar', () => {
    const out = html(<ui.ChannelStrip {...props} still level={{ rms: 0.1, peak: 0.5 }} />);
    expect(out).not.toContain('data-orientation="vertical"');
    expect(out).toContain('class="channel-strip-still"');
    expect(out).toContain('>-20<');
    expect(html(<ui.ChannelStrip {...props} still level={null} />)).toContain('−∞');
  });
});

describe('RoutingMatrix head and sizes', () => {
  const rows = [{ id: 'in', label: 'Input' }], cols = [{ id: 'echo', label: 'Echo' }];
  test('across names the columns level and sizes the cells', () => {
    const html = renderToStaticMarkup(<ui.RoutingMatrix label="Sends" rows={rows} cols={cols} cell={() => null} allowed={() => true} onToggle={() => {}}
      head="across" cellSize={40} labelWidth={64} />);
    expect(html).toContain('data-head="across"');
    expect(html).toContain('--cell:40px');
    expect(html).toContain('--matrix-label:64px');
  });
  test('the default is unchanged', () => {
    const html = renderToStaticMarkup(<ui.RoutingMatrix label="Sends" rows={rows} cols={cols} cell={() => null} allowed={() => true} onToggle={() => {}} />);
    expect(html).not.toContain('data-head');
    expect(html).not.toContain('--cell');
  });
});

describe('SendKnobRow canPre', () => {
  test('a send with canPre false has no Pre toggle', () => {
    const out = renderToStaticMarkup(<ui.SendKnobRow label="Sends" min={0} max={1} format={String} onChange={() => {}} onPre={() => {}}
      sends={[{ id: 'a', label: 'To Verb', value: 0.5, pre: false }, { id: 'b', label: 'Feedback', value: 0.4, pre: false, canPre: false }]} />);
    expect(out).toContain('To Verb pre-fader');
    expect(out).not.toContain('Feedback pre-fader');
  });
});
