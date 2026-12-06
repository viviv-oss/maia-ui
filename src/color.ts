// Colour conversion for a new maia-ui control, in the merope style @ snapshot/flow-engine (df1621e).

export interface Hsv { h: number; s: number; v: number }
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function hexToHsv(hex: string): Hsv {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Expected a six-digit hex colour');
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s), val = clamp(v);
  const chroma = val * sat, x = chroma * (1 - Math.abs((hue / 60) % 2 - 1)), m = val - chroma;
  const rgb = hue < 60 ? [chroma, x, 0] : hue < 120 ? [x, chroma, 0]
    : hue < 180 ? [0, chroma, x] : hue < 240 ? [0, x, chroma]
    : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
  return `#${rgb.map(c => Math.round((c + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}
