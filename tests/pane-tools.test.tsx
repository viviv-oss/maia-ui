// PaneTools (new in maia-ui): zoom maths, and the names and state a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { CollapseCard, FloatingBar, PaneOverlay, ZoomControl, ZOOM_MAX, ZOOM_MIN, clampZoom, stepZoom, wheelZoom, zoomLabel } from '../src/components/PaneTools';

describe('zoom maths', () => {
  test('clamps and rounds', () => {
    expect(clampZoom(9)).toBe(ZOOM_MAX);
    expect(clampZoom(0.1)).toBe(ZOOM_MIN);
    expect(clampZoom(Number.NaN)).toBe(1);
    expect(clampZoom(1.2345)).toBe(1.23);
  });
  test('steps through presets', () => {
    expect(stepZoom(1, 1)).toBe(1.1);
    expect(stepZoom(1, -1)).toBe(0.9);
    expect(stepZoom(ZOOM_MAX, 1)).toBe(ZOOM_MAX);
    expect(stepZoom(1.13, 1)).toBe(1.25);
  });
  test('a pinch zooms in on a negative delta and out on a positive one', () => {
    expect(wheelZoom(1, -10)).toBeGreaterThan(1);
    expect(wheelZoom(1, 10)).toBeLessThan(1);
    expect(wheelZoom(1, -100000)).toBeLessThanOrEqual(ZOOM_MAX);
    expect(zoomLabel(1.25)).toBe('125%');
  });
});

describe('PaneTools markup', () => {
  test('ZoomControl names its buttons and disables Fit at fit', () => {
    const h = renderToStaticMarkup(<ZoomControl zoom={1} onZoom={() => {}} />);
    expect(h).toContain('aria-label="Zoom out"');
    expect(h).toContain('aria-label="Zoom in"');
    expect(h).toContain('100%');
    expect(h).toMatch(/disabled[^>]*>Fit/);
  });
  test('CollapseCard is a button with aria-expanded and a hidden body when folded', () => {
    const h = renderToStaticMarkup(<CollapseCard title="A · Quiet" open={false} onOpen={() => {}} marks={{ picked: true }}>body</CollapseCard>);
    expect(h).toContain('aria-expanded="false"');
    expect(h).toContain('data-picked=""');
    expect(h).toMatch(/collapse-card-body"[^>]*hidden/);
  });
  test('FloatingBar is a labelled toolbar', () => {
    expect(renderToStaticMarkup(<FloatingBar label="Your picks">x</FloatingBar>)).toContain('role="toolbar" aria-label="Your picks"');
  });
  test('PaneOverlay renders nothing closed, and a modal dialog with steps open', () => {
    expect(renderToStaticMarkup(<PaneOverlay open={false} title="A" onClose={() => {}}>x</PaneOverlay>)).toBe('');
    const h = renderToStaticMarkup(<PaneOverlay open title="A · Quiet" onClose={() => {}} onNext={() => {}} position="1 of 3" zoom={1.5}>x</PaneOverlay>);
    expect(h).toContain('role="dialog"');
    expect(h).toContain('aria-modal="true"');
    expect(h).toContain('aria-label="Next"');
    expect(h).toContain('--pane-zoom:1.5');
  });
});

describe('control size token', () => {
  test('a bigger default scale, a 36 px tap floor, scoped to the pane chrome', () => {
    const css = readFileSync(new URL('../src/styles/pane-tools.css', import.meta.url), 'utf8');
    expect(css).toMatch(/--pane-control-scale:\s*1\.3/);
    expect(css).toMatch(/--pane-tap:\s*36px/);
    expect(css).toContain('.pane-scaled');
    expect(css).toContain('min-height: var(--pane-tap)');
  });
});
