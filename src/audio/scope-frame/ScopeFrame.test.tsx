// ScopeFrame: a canvas in a frame of the given height, with an optional label, and the canvas filling the frame.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('ScopeFrame', () => {
  test('a frame 120 px high by default, holding one canvas for the caller to draw in', () => {
    const out = html(<ui.ScopeFrame canvasRef={createRef<HTMLCanvasElement>()} />);
    expect(out).toBe('<div class="scope-frame" style="height:120px"><canvas></canvas></div>');
  });

  test('the height given, and a label in the corner when there is one', () => {
    const out = html(<ui.ScopeFrame label="Spectrum" height={200} canvasRef={createRef<HTMLCanvasElement>()} />);
    expect(out).toContain('style="height:200px"');
    expect(out).toContain('<span class="scope-label">Spectrum</span>');
  });

  test('the canvas fills the frame and the label never takes the pointer', () => {
    const css = readFileSync(join(import.meta.dir, 'scope-frame.css'), 'utf8');
    expect(css).toMatch(/\.scope-frame canvas \{[^}]*width: 100%;[^}]*height: 100%;/);
    expect(css).toMatch(/\.scope-label \{[^}]*pointer-events: none;/);
    expect(css).toContain('background: var(--surface-sunken)');
  });
});
