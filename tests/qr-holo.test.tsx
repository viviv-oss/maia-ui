// The QR encoder's error correction levels (decoded back with jsQR) and the holographic code's model and markup.
// The rendered look is proven in a browser by tools/qr-decode.ts (bun run test:qr): every variant must decode.
import { describe, expect, test } from 'bun:test';
import jsQR from 'jsqr';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import { qrContrast, qrHoloModel, qrMatrix } from '../src/qr.js';

/** A bare matrix as lit-on-dark pixels with a quiet zone, the way the holographic code shows it. */
function pixels(on: (x: number, y: number) => boolean, n: number, scale = 6) {
  const total = (n + 8) * scale, d = new Uint8ClampedArray(total * total * 4);
  for (let y = 0; y < total; y++) for (let x = 0; x < total; x++) {
    const mx = Math.floor(x / scale) - 4, my = Math.floor(y / scale) - 4;
    const v = mx >= 0 && my >= 0 && mx < n && my < n && on(mx, my) ? 235 : 8, i = (y * total + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  return { d, total };
}
const decode = (on: (x: number, y: number) => boolean, n: number) => { const { d, total } = pixels(on, n); return jsQR(d, total, total, { inversionAttempts: 'attemptBoth' })?.data; };

describe('qr levels', () => {
  const texts = ['a', 'https://box.tail0000.ts.net:5847/', 'https://box.tail0000.ts.net:1112/p/how-we-got-here?view=timeline#part-3', 'x'.repeat(110)];
  for (const ecl of ['L', 'M', 'Q', 'H'] as const) {
    test(`level ${ecl} decodes at every size it reaches`, () => {
      for (const t of texts) {
        const m = qrMatrix(t, { ecl });
        expect(decode((x, y) => m[y]![x]!, m.length)).toBe(t);
      }
    });
  }
  test('higher levels need bigger codes; H stops at 119 bytes', () => {
    const url = 'https://box.tail0000.ts.net:1112/p/how-we-got-here?view=timeline#part-3';
    expect(qrMatrix(url, { ecl: 'L' }).length).toBeLessThan(qrMatrix(url, { ecl: 'H' }).length);
    expect(qrMatrix('x'.repeat(119), { ecl: 'H' }).length).toBe(57);
    expect(() => qrMatrix('x'.repeat(120), { ecl: 'H' })).toThrow();
    expect(() => qrMatrix('a', { ecl: 'Z' as never })).toThrow();
    expect(qrMatrix('a')).toEqual(qrMatrix('a', { ecl: 'M' }));
  });
});

describe('qrHoloModel', () => {
  const url = 'https://box.tail0000.ts.net:5847/';
  test('a plain code keeps level M and draws every data module but the eyes', () => {
    const m = qrHoloModel(url);
    expect(m.ecl).toBe('M');
    expect(m.markBox).toBeNull();
    expect(m.on(0, 0)).toBe(false);
    expect(m.eye(3, 3) && m.eye(m.n - 1, 0) && m.eye(0, m.n - 1) && !m.eye(m.n - 1, m.n - 1)).toBe(true);
    expect(decode(m.on, m.n)).toBeUndefined(); // the eyes are drawn apart, as rings
    expect(decode((x, y) => m.on(x, y) || (m.eye(x, y) && m.matrix[y]![x]!), m.n)).toBe(url);
  });
  test('a mark switches to H and clears a centred box that still decodes', () => {
    const m = qrHoloModel(url, { mark: true });
    expect(m.ecl).toBe('H');
    const b = m.markBox!;
    expect(b.x * 2 + b.size).toBe(m.n);
    expect(b.size / m.n).toBeGreaterThan(0.18);
    expect(m.on(Math.floor(m.n / 2), Math.floor(m.n / 2))).toBe(false);
    expect(decode((x, y) => m.on(x, y) || (m.eye(x, y) && m.matrix[y]![x]!), m.n)).toBe(url);
    for (const markSize of [0.12, 0.3, 0.5]) {
      const k = qrHoloModel(url, { mark: true, markSize });
      expect(decode((x, y) => k.on(x, y) || (k.eye(x, y) && k.matrix[y]![x]!), k.n)).toBe(url);
    }
  });
  test('text too long for H drops the mark rather than failing', () => {
    const m = qrHoloModel('x'.repeat(180), { mark: true });
    expect(m.ecl).toBe('M');
    expect(m.markBox).toBeNull();
  });
  test('contrast helper', () => {
    expect(qrContrast([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 0);
    expect(qrContrast([124, 243, 255], [5, 5, 10])).toBeGreaterThan(7);
    expect(qrContrast([169, 155, 255], [5, 5, 10])).toBeGreaterThan(7);
  });
});

describe('HoloQr', () => {
  test('a named image with the code size; a node mark sits over the centre', () => {
    const out = renderToStaticMarkup(<ui.HoloQr value="https://x.ts.net/" size={120} label="QR code for the dev link" mark={<b>M</b>} />);
    expect(out).toContain('role="img"');
    expect(out).toContain('aria-label="QR code for the dev link"');
    expect(out).toContain('width:120px');
    expect(out).toContain('class="holo-qr-mark" aria-hidden="true"><b>M</b>');
  });
  test('renders nothing for text too long for a code', () => {
    expect(renderToStaticMarkup(<ui.HoloQr value={'x'.repeat(400)} />)).toBe('');
  });
  test('ShareLink shows a HoloQr when open', () => {
    const out = renderToStaticMarkup(<ui.ShareLink url="https://x.ts.net/" label="ozo dev" defaultOpen />);
    expect(out).toContain('class="holo-qr"');
    expect(out).toContain('aria-label="QR code for the ozo dev link"');
  });
});
