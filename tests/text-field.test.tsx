// TextField labelStyle: 'control' gives a text field the same label as the Stepper, Select or Slider beside it.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { TextField } from '../src/components/Controls';

describe('TextField labelStyle', () => {
  test('caps by default; control marks the label', () => {
    expect(renderToStaticMarkup(<TextField label="Name" value="" onChange={() => {}} />)).not.toContain('data-label');
    expect(renderToStaticMarkup(<TextField label="Groove" labelStyle="control" value="" onChange={() => {}} />)).toContain('data-label="control"');
  });
  test('control labels drop the upper case and use the control-label size', () => {
    const css = readFileSync(join(import.meta.dir, '../src/styles/glass.css'), 'utf8');
    expect(css).toMatch(/\.text-field\[data-label="control"\] > span \{[^}]*font-size: var\(--control-label[^}]*text-transform: none;/);
  });
});
