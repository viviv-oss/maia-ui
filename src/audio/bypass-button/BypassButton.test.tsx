// BypassButton: pressed state, words, the key in its name, compact.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const noop = () => {};
describe('BypassButton', () => {
  test('off: "Bypass", not pressed', () => {
    const out = renderToStaticMarkup(<ui.BypassButton on={false} onChange={noop} />);
    expect(out).toContain('aria-pressed="false"');
    expect(out).toContain('aria-label="Bypass (B), off"');
    expect(out).toContain('>Bypass</span>');
    expect(out).toContain('<svg');
  });
  test('on: "Bypassed", pressed, and says what you hear', () => {
    const out = renderToStaticMarkup(<ui.BypassButton on onChange={noop} shortcut="⌥B" />);
    expect(out).toContain('aria-pressed="true"');
    expect(out).toContain('aria-label="Bypass (⌥B), on: you hear the dry signal"');
    expect(out).toContain('>Bypassed</span>');
  });
  test('compact keeps the glyph and the name', () => {
    const out = renderToStaticMarkup(<ui.BypassButton on={false} onChange={noop} compact />);
    expect(out).not.toContain('bypass-button-word');
    expect(out).toContain('aria-label="Bypass (B), off"');
  });
});
