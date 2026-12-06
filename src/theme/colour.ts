// maia-ui themes: colour maths for the theme system (parse, mix, alpha, WCAG contrast). New in maia-ui, in the style of
// merope's tokens @ snapshot/flow-engine (df1621e). Hex in, hex out: #rgb, #rrggbb and #rrggbbaa are understood.

export interface Rgba { r: number; g: number; b: number; a: number }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const byte = (n: number) => Math.round(clamp01(n) * 255).toString(16).padStart(2, '0');

/** Parse #rgb, #rgba, #rrggbb or #rrggbbaa (the leading # is optional). Throws on anything else. */
export function parseHex(input: string): Rgba {
  let h = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3,4}$/i.test(h)) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) throw new Error(`Not a hex colour: ${input}`);
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) : 1 };
}

export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#?([0-9a-f]{3,4}|[0-9a-f]{6}([0-9a-f]{2})?)$/i.test(s.trim());

export function toHex({ r, g, b, a }: Rgba): string {
  return `#${byte(r)}${byte(g)}${byte(b)}${a < 1 ? byte(a) : ''}`;
}

/** Normalise any accepted hex to lower-case #rrggbb or #rrggbbaa. */
export const normHex = (s: string) => toHex(parseHex(s));

/** Mix two colours: t = 0 gives a, t = 1 gives b (alpha mixes too). */
export function mix(a: string, b: string, t: number): string {
  const x = parseHex(a), y = parseHex(b), k = clamp01(t);
  return toHex({ r: x.r + (y.r - x.r) * k, g: x.g + (y.g - x.g) * k, b: x.b + (y.b - x.b) * k, a: x.a + (y.a - x.a) * k });
}

/** The colour at a given opacity (#rrggbbaa). */
export function alpha(c: string, a: number): string {
  const x = parseHex(c);
  return toHex({ ...x, a: clamp01(a) });
}

/** Put a translucent colour over an opaque background; returns opaque #rrggbb. */
export function over(fg: string, bg: string): string {
  const f = parseHex(fg), b = parseHex(bg);
  const k = f.a;
  return toHex({ r: f.r * k + b.r * (1 - k), g: f.g * k + b.g * (1 - k), b: f.b * k + b.b * (1 - k), a: 1 });
}

/** Drop alpha (composite over the given ground, default black). */
export const opaque = (c: string, ground = '#000000') => over(c, over(ground, '#000000'));

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** WCAG relative luminance of an opaque colour. */
export function luminance(c: string): number {
  const { r, g, b } = parseHex(c);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio of text over a background. Translucent colours are composited (background over black first). */
export function contrast(text: string, background: string): number {
  const bg = opaque(background);
  const fg = over(text, bg);
  const [l1, l2] = [luminance(fg), luminance(bg)].sort((m, n) => n - m);
  return (l1 + 0.05) / (l2 + 0.05);
}

export const isDark = (c: string) => luminance(opaque(c)) < 0.2;

/** Move `c` toward `toward` in small steps until it reaches `ratio` against `bg` (or gets there). Used only on derived
 *  tokens; colours a scheme authored are kept as written and flagged by the contrast check instead. */
export function ensureContrast(c: string, bg: string, ratio: number, toward: string): string {
  let out = c;
  for (let t = 0; t <= 1.0001 && contrast(out, bg) < ratio; t += 0.05) out = mix(c, toward, t);
  return out;
}

/** The better of two inks for text on a fill. */
export const inkOn = (fill: string, dark = '#08080a', light = '#f6f6f3') =>
  contrast(dark, fill) >= contrast(light, fill) ? dark : light;
