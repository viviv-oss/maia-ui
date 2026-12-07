// CodeField (new in maia-ui): the digit filter and the markup contract.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CodeField, cleanCode } from '../src/index';

describe('cleanCode', () => {
  test('keeps digits only, at most length', () => {
    expect(cleanCode('12ab34')).toBe('1234');
    expect(cleanCode('1 2-3 4 5 6')).toBe('1234');
    expect(cleanCode('９９')).toBe('');            // not ASCII digits
    expect(cleanCode('123456', 6)).toBe('123456');
    expect(cleanCode('', 4)).toBe('');
  });
});

describe('CodeField markup', () => {
  test('masked by default, numeric, never autofilled, labelled', () => {
    const h = renderToStaticMarkup(<CodeField label="Guest code" value="12" onChange={() => {}} />);
    expect(h).toContain('type="password"');
    expect(h).toContain('inputMode="numeric"');
    expect(h).toContain('autoComplete="off"');
    expect(h).toContain('spellCheck="false"');
    expect(h).toContain('maxLength="4"');
    expect(h).toContain('>Guest code</label>');
    expect(h).toContain('aria-label="Show the Guest code"');
    expect(h).toContain('2 of 4 digits');
  });
  test('revealed starts as text; length and a full code show in the hint', () => {
    const h = renderToStaticMarkup(<CodeField label="C" value="123456" length={6} revealed onChange={() => {}} />);
    expect(h).toContain('type="text"');
    expect(h).toContain('maxLength="6"');
    expect(h).toContain('6 digits');
    expect(h).toContain('aria-label="Hide the C"');
  });
  test('disabled disables the box and the button', () => {
    const h = renderToStaticMarkup(<CodeField label="C" value="" onChange={() => {}} disabled />);
    expect((h.match(/disabled/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
