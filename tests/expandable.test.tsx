import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('Expandable', () => {
  test('a closed picture is one button that says what pressing does', () => {
    const h = renderToStaticMarkup(<ui.Expandable src="/s.jpg" full="/f.jpg" alt="A view" width={640} height={400} caption="cap" />);
    expect(h).toContain('aria-expanded="false"'); expect(h).toContain('aria-label="Enlarge: A view"');
    expect(h).toContain('src="/s.jpg"'); expect(h).not.toContain('/f.jpg'); expect(h).toContain('loading="lazy"'); expect(h).toContain('<figcaption>cap</figcaption>');
  });
  test('a downward swipe dismisses the sheet when far or fast enough', () => {
    expect(ui.sheetDismisses(120, 400)).toBe(true);
    expect(ui.sheetDismisses(50, 50)).toBe(true);
    expect(ui.sheetDismisses(50, 400)).toBe(false);
    expect(ui.sheetDismisses(-200, 100)).toBe(false);
  });
  test('morph runs the change directly when held still or without view transitions', () => {
    let n = 0; ui.morph(() => n++, true); ui.morph(() => n++, false); expect(n).toBe(2);
  });
});
