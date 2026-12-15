// Param and ControlGrid: how the value is written, which look wins (variant, grid, app default), and the grid's columns and toggle.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('Param value text', () => {
  test('no more decimals than the step needs, then the unit', () => {
    expect(html(<ui.Param label="Mix" value={0.333333} min={0} max={1} step={0.01} onChange={noop} />)).toContain('aria-valuetext="0.33"');
    expect(html(<ui.Param label="Hue" value={210} min={0} max={360} step={1} unit="°" onChange={noop} />)).toContain('aria-valuetext="210 °"');
  });

  test('format wins over unit', () => {
    const out = html(<ui.Param label="Glow" value={0.4} min={0} max={1} unit="x" format={(n) => `${Math.round(n * 100)}%`} onChange={noop} />);
    expect(out).toContain('aria-valuetext="40%"');
    expect(out).not.toContain('0.4 x');
  });
});

describe('which look a Param takes', () => {
  test('a slider by default', () => {
    const out = html(<ui.Param label="Mix" value={0.5} min={0} max={1} onChange={noop} />);
    expect(out).toContain('type="range"');
    expect(out).not.toContain('knob-dial');
  });

  test('the app default from ParamDisplayProvider, then the grid, then variant', () => {
    const p = <ui.Param label="Mix" value={0.5} min={0} max={1} onChange={noop} />;
    expect(html(<ui.ParamDisplayProvider value="dial">{p}</ui.ParamDisplayProvider>)).toContain('knob-dial');
    expect(html(<ui.ParamDisplayProvider value="dial"><ui.ControlGrid display="slider">{p}</ui.ControlGrid></ui.ParamDisplayProvider>)).toContain('type="range"');
    expect(html(<ui.ControlGrid display="slider"><ui.Param variant="dial" label="Mix" value={0.5} min={0} max={1} onChange={noop} /></ui.ControlGrid>)).toContain('knob-dial');
  });

  test('dial-only props reach the Knob', () => {
    const out = html(<ui.Param variant="dial" look="hardware" layout="beside" label="Zoom" value={1} min={0} max={2} onClick={noop} defaultValue={1} onChange={noop} />);
    expect(out).toContain('data-look="hardware"');
    expect(out).toContain('data-layout="beside"');
    expect(out).toContain('aria-description="Press Return for the next option. Delete resets it."');
  });

  test('disabled reaches either look', () => {
    expect(html(<ui.Param variant="dial" label="Q" value={0.5} min={0} max={1} disabled onChange={noop} />)).toContain('aria-disabled="true"');
    expect(html(<ui.Param label="Q" value={0.5} min={0} max={1} disabled onChange={noop} />)).toContain('disabled=""');
  });
});

describe('ControlGrid', () => {
  test('slider mode sets the columns; dial mode leaves packing to the stylesheet', () => {
    expect(html(<ui.ControlGrid columns={2} display="slider"><span /></ui.ControlGrid>)).toContain('grid-template-columns:repeat(2, minmax(0, 1fr))');
    expect(html(<ui.ControlGrid><span /></ui.ControlGrid>)).toContain('repeat(3, minmax(0, 1fr))');
    const dial = html(<ui.ControlGrid columns={2} display="dial"><span /></ui.ControlGrid>);
    expect(dial).toContain('data-display="dial"');
    expect(dial).not.toContain('grid-template-columns');
  });

  test('the Sliders / Dials toggle shows with a title, a storageKey or onDisplay, and can be turned off', () => {
    expect(html(<ui.ControlGrid><span /></ui.ControlGrid>)).not.toContain('role="radiogroup"');
    expect(html(<ui.ControlGrid storageKey="fx"><span /></ui.ControlGrid>)).toContain('aria-label="Control style"');
    expect(html(<ui.ControlGrid onDisplay={noop}><span /></ui.ControlGrid>)).toContain('role="radiogroup"');
    const titled = html(<ui.ControlGrid title="Engine" toggle={false}><span /></ui.ControlGrid>);
    expect(titled).toContain('class="pane-group-title">Engine<');
    expect(titled).not.toContain('role="radiogroup"');
  });
});
