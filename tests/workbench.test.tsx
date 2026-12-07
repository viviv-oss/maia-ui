// maia-ui tests for Workbench and ReadoutStrip: the markup contract (a named region, the inspector width and stack
// point handed to the CSS, readouts with words and an optional meter).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('Workbench', () => {
  test('a named region with stage, below and inspector in order', () => {
    const h = html(<ui.Workbench label="ozo-d" stage={<i>stage</i>} below={<b>below</b>} inspector={<u>inspector</u>} />);
    expect(h).toContain('aria-label="ozo-d"');
    expect(h).toContain('data-stack="760"');
    expect(h).toContain('--workbench-side:360px');
    expect(h.indexOf('stage')).toBeLessThan(h.indexOf('below'));
    expect(h.indexOf('below')).toBeLessThan(h.indexOf('inspector</u>'));
  });
  test('width and stack point are passed through', () => {
    const h = html(<ui.Workbench label="x" stage={null} inspector={null} inspectorWidth={400} stackBelow={900} className="mine" />);
    expect(h).toContain('--workbench-side:400px');
    expect(h).toContain('data-stack="900"');
    expect(h).toContain('class="workbench mine"');
  });
});

describe('ReadoutStrip', () => {
  test('a labelled group of readouts; tone, wide and meter only when asked', () => {
    const h = html(<ui.ReadoutStrip label="Health">
      <ui.Readout label="CPU" value="61.8%" />
      <ui.Readout label="Bitrate" value="6.0 Mb/s" meter={0.5} meterLabel="Bitrate: 6.0 of 6 Mb/s" tone="warn" wide note="of 6" />
    </ui.ReadoutStrip>);
    expect(h).toContain('role="group" aria-label="Health"');
    expect(h).toContain('data-tone="neutral"');
    expect(h).toContain('data-tone="warn" data-wide="true"');
    expect(h.match(/role="meter"/g)?.length).toBe(1);
    expect(h).toContain('aria-label="Bitrate: 6.0 of 6 Mb/s"');
    expect(h).toContain('class="readout-note">of 6<');
  });
});
