// maia-ui tests for PropFields: defaults from a spec, and each kind drawn with its maia-ui control.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const FIELDS: ui.FieldSpec[] = [
  { kind: 'number', id: 'size', label: 'Size', min: 24, max: 120, step: 1, unit: 'px', default: 64 },
  { kind: 'number', id: 'turn', label: 'Turn', min: 0, max: 1, control: 'dial' },
  { kind: 'choice', id: 'look', label: 'Look', options: [{ value: 'line', label: 'Line' }, { value: 'hardware', label: 'Hardware' }], control: 'segmented' },
  { kind: 'choice', id: 'tone', label: 'Tone', options: [{ value: 'neutral', label: 'Neutral' }, { value: 'accent', label: 'Accent' }] },
  { kind: 'bool', id: 'on', label: 'On', hint: 'Turns it on' },
  { kind: 'color', id: 'accent', label: 'Accent', default: '#7cf3ff' },
  { kind: 'text', id: 'name', label: 'Name', placeholder: 'Drive' },
];

describe('PropFields', () => {
  test('fieldDefaults fills every field', () => {
    expect(ui.fieldDefaults(FIELDS)).toEqual({ size: 64, turn: 0, look: 'line', tone: 'neutral', on: false, accent: '#7cf3ff', name: '' });
  });
  test('each kind is its maia-ui control', () => {
    const out = renderToStaticMarkup(<ui.PropFields fields={FIELDS} values={ui.fieldDefaults(FIELDS)} onChange={() => {}} trailing={(f) => <i data-t={f.id} />} />);
    expect(out).toContain('hw-slider');              // number: hardware Slider
    expect(out).toContain('64 px');
    expect(out).toContain('data-look="hardware"');   // dial: the Dial-look knob
    expect(out).toContain('role="radiogroup"');      // segmented choice
    expect(out).toContain('Neutral');                // select
    expect(out).toContain('role="switch"');          // toggle
    expect(out).toContain('#7CF3FF');                // colour picker
    expect(out).toContain('placeholder="Drive"');    // text
    expect(out).toContain('Turns it on');            // hint
    expect(out).toContain('data-t="name"');          // trailing per row
    expect(out.match(/class="prop-field"/g)?.length).toBe(FIELDS.length);
  });
});
