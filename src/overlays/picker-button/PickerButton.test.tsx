// PickerButton: the trigger's markup (value, name, a drawn chevron, closed to start) and its panel when open.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';
import { PickerButton } from './PickerButton';

describe('PickerButton', () => {
  test('a trigger with the value, an accessible name and a drawn chevron, closed to start', () => {
    const html = renderToStaticMarkup(<PickerButton value="Deep and dubby" label="Station: Deep and dubby. Open the station grid." panelLabel="Pick a station">THE-PANEL</PickerButton>);
    expect(html).toContain('aria-label="Station: Deep and dubby. Open the station grid."');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('<span class="picker-button-value">Deep and dubby</span>');
    expect(html).toContain('<svg');
    expect(html).not.toContain('▾');
    expect(html).not.toContain('THE-PANEL');
  });
  test('open (controlled) says so; the index exports it', () => {
    const html = renderToStaticMarkup(<PickerButton open value="A" label="Pick A" panelLabel="Pick">{(close) => <button onClick={close}>x</button>}</PickerButton>);
    expect(html).toContain('aria-expanded="true"');
    expect(typeof ui.PickerButton).toBe('function');
  });
});
