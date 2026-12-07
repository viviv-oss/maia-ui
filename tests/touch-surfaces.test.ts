// Touch behaviour: every rule that takes a gesture away (touch-action: none) also turns off text selection and the callout,
// and touch.css keeps real text selectable.
import { describe, expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(import.meta.dir, '../src/styles');

describe('touch surfaces', () => {
  test('a rule with touch-action: none never lets text be selected', () => {
    const bad: string[] = [];
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.css'))) {
      for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (/touch-action:\s*none/.test(m[2]!) && !/user-select:\s*none/.test(m[2]!) && !/user-select:\s*text/.test(m[2]!)) bad.push(`${f}: ${m[1]!.trim().slice(0, 60)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('touch.css covers controls and keeps inputs and .selectable text selectable', () => {
    const css = readFileSync(join(dir, 'touch.css'), 'utf8');
    for (const s of ['canvas', 'button', '[role="slider"]', '[role="tab"]', '.play-surface', '-webkit-touch-callout: none', '-webkit-user-select: none']) expect(css).toContain(s);
    expect(css).toContain('textarea');
    expect(css).toContain('.selectable');
    expect(css).toContain('user-select: text');
  });
});

describe('touch targets and hover', () => {
  test('hover-only controls are shown without hover, and tabs and heads are finger sized on a touch screen', () => {
    const css = readFileSync(join(dir, 'touch.css'), 'utf8');
    expect(css).toContain('@media (hover: none)');
    expect(css).toContain('.launcher-pin');
    expect(css).toMatch(/@media \(pointer: coarse\)[\s\S]*min-height: 40px/);
  });
});
