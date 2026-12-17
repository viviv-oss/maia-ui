// ChainSlot: the latency words and sum, and the markup (switch, chips, tools only when wired, missing, open page).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { ChainSlot, chainLatency, chainLatencyText } from './ChainSlot';

describe('latency', () => {
  test('none is 0; otherwise samples and ms at the rate', () => {
    expect(chainLatencyText(0)).toBe('0');
    expect(chainLatencyText(4096, 48000)).toBe('4096 smp · 85 ms');
    expect(chainLatencyText(256, 48000)).toBe('256 smp · 5.3 ms');
    expect(chainLatencyText(Number.NaN)).toBe('0');
    expect(chainLatencyText(-5)).toBe('0');
  });
  test('a chain sums every slot, On or not', () => {
    expect(chainLatency([{ latency: 0 }, { latency: 4096 }, { latency: 1192 }])).toBe(5288);
    expect(chainLatency([])).toBe(0);
  });
});

describe('markup', () => {
  test('name, subtitle, On as a switch, chips', () => {
    const html = renderToStaticMarkup(<ChainSlot index={2} name="beleb" subtitle="Dynamic EQ" on onToggle={() => {}} latency={4096} sampleRate={48000} cpu="1.2 %" />);
    expect(html).toContain('aria-label="2: beleb, Dynamic EQ"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('4096 smp · 85 ms');
    expect(html).toContain('CPU 1.2 %');
    expect(html).not.toContain('data-off');
  });
  test('tools only when wired; Off marked; the page only while open', () => {
    const bare = renderToStaticMarkup(<ChainSlot index={1} name="sosos" on={false} page={<i>page</i>} />);
    expect(bare).toContain('data-off');
    expect(bare).not.toContain('class="chain-slot-tool"');
    expect(bare).not.toContain('<i>page</i>');
    const full = renderToStaticMarkup(<ChainSlot index={1} name="sosos" on open onOpen={() => {}} onMoveUp={() => {}} onMoveDown={() => {}} onRemove={() => {}} page={<i>page</i>} />);
    for (const t of ['Move sosos up', 'Move sosos down', 'Close sosos&#x27;s page', 'Remove sosos']) expect(full).toContain(t);
    expect(full).toContain('<i>page</i>');
  });
  test('missing says what it needs; controls and aside go in the body', () => {
    const html = renderToStaticMarkup(<ChainSlot index={3} name="cavac" on missing="Needs cavac 0.2" aside={<b>view</b>}><span>knobs</span></ChainSlot>);
    expect(html).toContain('data-missing');
    expect(html).toContain('Needs cavac 0.2');
    expect(html).toContain('chain-slot-controls');
    expect(html).toContain('<b>view</b>');
  });
  test('exported from the package', () => {
    expect(ui.ChainSlot).toBe(ChainSlot);
    expect(ui.chainLatency).toBe(chainLatency);
  });
});
