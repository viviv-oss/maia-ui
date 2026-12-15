// Phones and tablets: rules that keep maia-ui usable under a finger and inside iOS Safari's moving toolbars.
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const styles = join(import.meta.dir, '../src/styles');
const sheets = readdirSync(styles).filter((f) => f.endsWith('.css')).map((f) => ({ f, css: readFileSync(join(styles, f), 'utf8').replace(/\/\*[^]*?\*\//g, '') }));

describe('touch', () => {
  test('fields are 16 px on touch screens, so iOS does not zoom the page when one takes focus', () => {
    const scale = sheets.find((s) => s.f === 'scale.css')!.css;
    const coarse = scale.slice(scale.indexOf('@media (pointer: coarse)'));
    for (const sel of ['.text-field input', '.search-field input', '.number-field input', '.select-wrap :is(select, .select-trigger)', '.combobox-field input', '.stepper-input']) expect(coarse).toContain(sel);
    expect(coarse).toMatch(/\.stepper-input \{\s*font-size: 16px;/);
  });

  test('PlayButton is at least 44 px under a finger (36 px with a mouse)', () => {
    const scale = sheets.find((s) => s.f === 'scale.css')!.css;
    expect(scale.slice(scale.indexOf('@media (pointer: coarse)'))).toMatch(/\.play-button \{\s*min-width: 44px;\s*min-height: 44px;/);
  });

  test('every 100vh height has a 100dvh line after it (the visible height under iOS toolbars)', () => {
    for (const { f, css } of sheets) {
      for (const rule of css.split('}')) {
        for (const m of rule.matchAll(/(max-height|height|min-height):[^;]*100vh[^;]*;/g)) {
          const rest = rule.slice(m.index! + m[0].length);
          expect({ f, line: m[0], dvh: new RegExp(`${m[1]}:[^;]*100dvh`).test(rest) }).toEqual({ f, line: m[0], dvh: true });
        }
      }
    }
  });
});
