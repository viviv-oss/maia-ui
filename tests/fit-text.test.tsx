// FitText is new in maia-ui (15 Dec 2026).
// FitText: where long strings break, how middle mode cuts, the clamp and reveal variables, keyboard reach, the tip check,
// pass-through, and the stylesheet's reveal and reduced-motion paths.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { FitText, fitTextCut, fitTextMiddle, fitTextPieces, fitTextTail, fitTextTitle } from '../src/components/FitText';

const URL = 'GET {{baseUrl}}/v1/orders/{{orderId}}/items?includeArchived=true&limit=200';
const PATH = 'src/features/orders/components/OrderItemsTable.test.tsx';
const css = readFileSync(`${import.meta.dir}/../src/styles/fit-text.css`, 'utf8');
/** The text a reader would copy out of some markup. */
const plain = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
/** The inner markup of the first element with `cls`. */
const part = (h: string, cls: string) => { const m = h.match(new RegExp(`class="${cls}">(.*?)</span>`)); return m ? plain(m[1]!) : null; };

describe('fitTextPieces', () => {
  test('pieces always join back to the full text', () => {
    for (const s of ['', 'x', 'GET /v1/orders/{{orderId}}/items?limit=20&offset=0', 'https://example.com/a/b.c-d_e:f', '{{base}}{{path}}', 'unclosed {{orderId', 'camelCaseIdentifierWithManyWordsInside', '////', 'a??b&&c==d', 'C:\\data\\logs\\file.txt']) {
      expect(fitTextPieces(s).join('')).toBe(s);
    }
  });
  test('breaks after separators and around variables', () => {
    expect(fitTextPieces('/v1/orders/{{orderId}}')).toEqual(['/', 'v1/', 'orders/', '{{orderId}}']);
    expect(fitTextPieces('a.b-c_d')).toEqual(['a.', 'b-', 'c_', 'd']);
    expect(fitTextPieces('x?a=1&b=2')).toEqual(['x?', 'a=', '1&', 'b=', '2']);
    expect(fitTextPieces('https://h.io')).toEqual(['https://', 'h.', 'io']);
  });
  test('a variable stays whole and an unclosed one still breaks before it', () => {
    expect(fitTextPieces('{{base_url}}/x')).toEqual(['{{base_url}}', '/', 'x']);
    expect(fitTextPieces('/p/{{orderId')).toEqual(['/', 'p/', '{{orderId']);
  });
  test('camelCase splits only inside long pieces', () => {
    expect(fitTextPieces('camelCase').length).toBe(1);
    expect(fitTextPieces('aVeryLongCamelCasedIdentifier').length).toBeGreaterThan(1);
  });
});

describe('fitTextMiddle', () => {
  test('keeps the file name', () => {
    const s = 'src/features/very/deep/directory/structure/UserProfileCard.tsx';
    const [h, t] = fitTextMiddle(s);
    expect(h + t).toBe(s);
    expect(t).toBe('/UserProfileCard.tsx');
  });
  test('caps a huge last segment and handles no separator', () => {
    expect(fitTextMiddle('/' + 'a'.repeat(80))[1].length).toBe(26);
    const [h, t] = fitTextMiddle('a-really-long-branch-name-without-slashes-v2');
    expect(t.length >= 6 && t.length <= 12 && h.length > t.length).toBe(true);
  });
  test('short strings and explicit tails', () => {
    expect(fitTextMiddle('short.ts')).toEqual(['short.ts', '']);
    expect(fitTextMiddle('0123456789abcdefghij', 4)).toEqual(['0123456789abcdef', 'ghij']);
    expect(fitTextMiddle('0123456789abcdefghij', 0)).toEqual(['0123456789abcdefghij', '']);
    expect(fitTextMiddle('0123456789abcdefghij', 999)[0].length).toBe(4);
    expect(fitTextTail('dir/sub/')).toBe(5);
  });
});

describe('FitText', () => {
  test('keeps the whole string in the page, with <wbr> break points that add no characters', () => {
    const h = renderToStaticMarkup(<FitText text={URL} />);
    expect(plain(h)).toBe(URL);
    expect((h.match(/<wbr\/>/g) ?? []).length).toBeGreaterThan(5);
    expect(h).toContain('class="fit-text"'); expect(h).toContain('data-mode="wrap"');
  });
  test('wrap publishes its line clamp and reveal limit as CSS variables', () => {
    const h = renderToStaticMarkup(<FitText text={URL} lines={3} maxLines={8} />);
    expect(h).toContain('--fit-text-lines:3'); expect(h).toContain('--fit-text-max:8');
  });
  test('single-line modes clamp to one line and the reveal never shrinks below lines', () => {
    const h = renderToStaticMarkup(<FitText text={URL} mode="ellipsis" lines={4} maxLines={2} />);
    expect(h).toContain('data-mode="ellipsis"'); expect(h).toContain('--fit-text-lines:1'); expect(h).toContain('--fit-text-max:4');
  });
  test('middle splits into a head and the file-name tail', () => {
    const h = renderToStaticMarkup(<FitText text={PATH} mode="middle" />);
    expect(part(h, 'fit-text-head')).toBe('src/features/orders/components');
    expect(part(h, 'fit-text-tail')).toBe('/OrderItemsTable.test.tsx');
    expect(plain(h)).toBe(PATH);
  });
  test('middle honours an explicit tail and leaves short strings whole', () => {
    expect(part(renderToStaticMarkup(<FitText text={PATH} mode="middle" tail={8} />), 'fit-text-tail')).toBe('test.tsx');
    const short = renderToStaticMarkup(<FitText text="short.ts" mode="middle" />);
    expect(short).not.toContain('fit-text-tail'); expect(part(short, 'fit-text-head')).toBe('short.ts');
  });
  test('focusable makes it reachable with Tab so keyboard users can reveal the rest', () => {
    expect(renderToStaticMarkup(<FitText text={URL} />)).not.toContain('tabindex');
    expect(renderToStaticMarkup(<FitText text={URL} focusable />)).toContain('tabindex="0"');
  });
  test('renders as another element, passes attributes through, and children replace the plain text', () => {
    const h = renderToStaticMarkup(<FitText as="a" href="https://example.com/docs" text="https://example.com/docs" className="fit-text-grow" aria-label="Docs link"><mark>example</mark>.com</FitText>);
    expect(h.startsWith('<a ')).toBe(true);
    expect(h).toContain('href="https://example.com/docs"'); expect(h).toContain('class="fit-text fit-text-grow"'); expect(h).toContain('aria-label="Docs link"');
    expect(h).toContain('<mark>example</mark>'); expect(plain(h)).toBe('example.com');
  });
  test('the reveal never adds a title on its own: the title is the tip check only', () => {
    expect(renderToStaticMarkup(<FitText text={URL} tip />)).not.toContain('title=');
  });
});

describe('tip', () => {
  /** A stand-in element: the sizes FitText reads on hover, and its title. */
  const fake = (s: Partial<{ scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number }>, head: { scrollWidth: number; clientWidth: number } | null = null) => {
    const attrs = new Map<string, string>();
    return { scrollWidth: 100, clientWidth: 100, scrollHeight: 20, clientHeight: 20, ...s, attrs,
      setAttribute: (k: string, v: string) => void attrs.set(k, v), removeAttribute: (k: string) => void attrs.delete(k),
      querySelector: (() => head) as unknown as HTMLElement['querySelector'] };
  };
  test('sets a title only when the text really is cut, and takes it away again', () => {
    const el = fake({});
    fitTextTitle(el, URL); expect(el.attrs.has('title')).toBe(false);
    el.scrollHeight = 60; fitTextTitle(el, URL); expect(el.attrs.get('title')).toBe(URL);
    el.scrollHeight = 20; fitTextTitle(el, URL); expect(el.attrs.has('title')).toBe(false);
  });
  test('in middle mode it also checks the head, which is where middle mode cuts', () => {
    const el = fake({}, { scrollWidth: 300, clientWidth: 120 });
    fitTextTitle(el, PATH); expect(el.attrs.get('title')).toBe(PATH);
  });
  test('a pixel of rounding is not a cut', () => {
    expect(fitTextCut({ scrollWidth: 101, clientWidth: 100, scrollHeight: 21, clientHeight: 20 })).toBe(false);
    expect(fitTextCut({ scrollWidth: 103, clientWidth: 100, scrollHeight: 20, clientHeight: 20 })).toBe(true);
  });
});

describe('fit-text.css', () => {
  test('every mode reveals in place on hover, focus and in a hovered host row', () => {
    for (const m of ['wrap', 'ellipsis', 'middle']) {
      expect(css).toContain(`.fit-text[data-mode="${m}"]:is(:hover, :focus, :focus-within), .fit-text-host:is(:hover, :focus-within) .fit-text[data-mode="${m}"]`);
    }
    expect(css).toContain('max-height: calc(var(--fit-text-max) * var(--_ft-lh) * 1em)');
  });
  test('focus shows the ring and the holo spectrum edge', () => {
    expect(css).toContain('.fit-text:focus-visible { outline: 2px solid var(--focus');
    expect(css).toContain('.fit-text:focus-visible::after { opacity: 1; }');
    expect(css).toContain('var(--viviv-ecto');
  });
  test('reduced motion, Calm and Performance make the reveal instant', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .fit-text, .fit-text::after { transition: none; } }');
    expect(css).toContain('html:is([data-motion="reduce"], [data-calm="on"], [data-performance="on"]) .fit-text,');
  });
  test('maia tokens only: no raw fills of its own', () => {
    expect(css).not.toMatch(/background:\s*(#|rgb)/);
    expect(css).toContain('var(--ease');
  });
});
