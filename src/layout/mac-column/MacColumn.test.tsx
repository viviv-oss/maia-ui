// MacColumn: snap and keys, slider and handle markup, and a column that shows the current subject's options.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

describe('columnSnap and columnKey', () => {
  test('snaps into range', () => {
    expect(ui.columnSnap(2.4, 1, 8, 1)).toBe(2);
    expect(ui.columnSnap(99, 1, 8, 1)).toBe(8);
  });
  test('arrows step, Home and End go to the ends', () => {
    expect(ui.columnKey('ArrowRight', false, 2, 1, 8, 1)).toBe(3);
    expect(ui.columnKey('Home', false, 4, 1, 8, 1)).toBe(1);
    expect(ui.columnKey('a', false, 4, 1, 8, 1)).toBeNull();
  });
});

describe('markup', () => {
  test('ColumnSlider is a named range with its value', () => {
    const html = renderToStaticMarkup(<ui.ColumnSlider label="Height" value={4} min={1} max={12} unit="u" onChange={() => {}} />);
    expect(html).toContain('Height');
    expect(html).toContain('4 u');
    expect(html).toContain('type="range"');
  });
  test('ControlHandle is a slider named for its axis', () => {
    const html = renderToStaticMarkup(<ui.ControlHandle label="X units" axis="x" value={2} min={1} max={8} unit="u" onChange={() => {}} />);
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-label="X units"');
    expect(html).toContain('data-axis="x"');
  });
  test('MacColumn shows the subject, its sections and the elements list', () => {
    const html = renderToStaticMarkup(
      <ui.MacColumn
        label="Inspector"
        title="Bin"
        meta="Grid unit 42 mm"
        sections={[{ id: 'size', title: 'Size', fields: [{ kind: 'readout', id: 'm', label: 'Width', value: '84 mm' }] }]}
        items={[{ id: 'a', label: 'Bin 2×2' }]}
        selectedItem="a"
      />,
    );
    expect(html).toContain('aria-label="Inspector"');
    expect(html).toContain('Bin');
    expect(html).toContain('Grid unit 42 mm');
    expect(html).toContain('84 mm');
    expect(html).toContain('Bin 2×2');
    expect(html).toContain('aria-pressed="true"');
  });
});
