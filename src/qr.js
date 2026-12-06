// maia-ui QR codes: a small, dependency-free QR Code encoder (byte mode, error correction L, M, Q or H, versions 1 to
// 10, so up to 213 bytes at M: plenty for a link), and the holographic renderer (rounded "liquid" modules, ringed finder
// eyes with a lit core, a slow iridescent sheen on a dark ground; see docs/qr.md). Plain JavaScript in one file so pages
// without a build step can load it as a module too (the Quark shell serves it as /maia-qr.js); the types are in
// qr.d.ts. Written for maia-ui from the QR Code specification (ISO/IEC 18004).

// Error correction codewords per block and block count, by version (index 0 unused), and the two format bits.
const LEVELS = {
  L: { bits: 1, ecc: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18], blocks: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4] },
  M: { bits: 0, ecc: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], blocks: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5] },
  Q: { bits: 3, ecc: [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24], blocks: [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8] },
  H: { bits: 2, ecc: [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28], blocks: [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8] },
};
const MAX_VERSION = 10;

/** Modules that carry data or error correction (everything but the function patterns), in bits. */
function rawModules(ver) {
  let n = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const align = Math.floor(ver / 7) + 2;
    n -= (25 * align - 10) * align - 55;
    if (ver >= 7) n -= 36;
  }
  return n;
}

const dataCodewords = (ver, lv) => Math.floor(rawModules(ver) / 8) - lv.ecc[ver] * lv.blocks[ver];

/** GF(256) multiply with the QR polynomial 0x11D. */
function mul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function rsDivisor(degree) {
  const out = new Array(degree).fill(0);
  out[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < out.length; j++) {
      out[j] = mul(out[j], root);
      if (j + 1 < out.length) out[j] ^= out[j + 1];
    }
    root = mul(root, 2);
  }
  return out;
}

function rsRemainder(data, divisor) {
  const out = new Array(divisor.length).fill(0);
  for (const b of data) {
    const f = b ^ out.shift();
    out.push(0);
    divisor.forEach((c, i) => { out[i] ^= mul(c, f); });
  }
  return out;
}

function alignPositions(ver, size) {
  if (ver === 1) return [];
  const n = Math.floor(ver / 7) + 2;
  const step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
  const out = [6];
  for (let pos = size - 7; out.length < n; pos -= step) out.splice(1, 0, pos);
  return out;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** A penalty in the spirit of the specification's (runs, 2x2 blocks, balance); any mask decodes, this just picks a calm one. */
function penalty(m) {
  const size = m.length;
  let p = 0;
  for (let y = 0; y < size; y++) {
    for (const line of [(i) => m[y][i], (i) => m[i][y]]) {
      let run = 1;
      for (let i = 1; i <= size; i++) {
        if (i < size && line(i) === line(i - 1)) run++;
        else { if (run >= 5) p += run - 2; run = 1; }
      }
    }
  }
  let dark = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (m[y][x]) dark++;
    if (x < size - 1 && y < size - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  }
  p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  return p;
}

/**
 * The QR matrix for `text` (UTF-8, byte mode): rows of booleans, true is dark. No quiet zone; leave four light modules
 * around it when drawing. `ecl` is the error correction level, 'M' by default (use 'H' when a mark covers the centre).
 * Throws when the text is longer than version 10 holds at that level (213 bytes at M, 119 at H).
 * @param {string} text
 * @param {{ ecl?: 'L' | 'M' | 'Q' | 'H' }} [opts]
 * @returns {boolean[][]}
 */
export function qrMatrix(text, opts = {}) {
  const ecl = opts.ecl ?? 'M';
  const lv = LEVELS[ecl];
  if (!lv) throw new Error(`qrMatrix: unknown error correction level ${ecl}`);
  const bytes = Array.from(new TextEncoder().encode(text));
  let ver = 1;
  const bitsFor = (v) => 4 + (v < 10 ? 8 : 16) + bytes.length * 8;
  while (ver <= MAX_VERSION && bitsFor(ver) > dataCodewords(ver, lv) * 8) ver++;
  if (ver > MAX_VERSION) throw new Error(`qrMatrix: ${bytes.length} bytes is more than a version ${MAX_VERSION} code holds at level ${ecl}`);

  // Data bits: mode, count, bytes, terminator, padding.
  const bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4);
  put(bytes.length, ver < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const cap = dataCodewords(ver, lv) * 8;
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // Error correction, split into blocks and interleaved.
  const nBlocks = lv.blocks[ver], eccLen = lv.ecc[ver];
  const raw = Math.floor(rawModules(ver) / 8);
  const nShort = nBlocks - (raw % nBlocks);
  const shortLen = Math.floor(raw / nBlocks);
  const div = rsDivisor(eccLen);
  const blocks = [];
  for (let i = 0, k = 0; i < nBlocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, div);
    if (i < nShort) dat.push(0);
    blocks.push(dat.concat(ecc));
  }
  const codewords = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) codewords.push(b[i]); });

  // Function patterns.
  const size = ver * 4 + 17;
  const mods = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => { mods[y][x] = dark; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(x, y, d !== 2 && d !== 4);
    }
  }
  const al = alignPositions(ver, size), last = al.length - 1;
  al.forEach((ax, i) => al.forEach((ay, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const drawFormat = (mask) => {
    const d = (lv.bits << 3) | mask;
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const f = ((d << 10) | rem) ^ 0x5412;
    const bit = (i) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const v = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((v >>> i) & 1) === 1, a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(a, b, dark); set(b, a, dark);
    }
  }

  // Codewords, zigzag from the bottom right.
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && i < codewords.length * 8) { mods[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }

  // The calmest mask.
  let best = null, bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const trial = mods.map((row, y) => row.map((dark, x) => (fn[y][x] ? dark : dark !== MASKS[m](x, y))));
    const keep = mods.map((r) => r.slice());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) mods[y][x] = trial[y][x];
    drawFormat(m);
    const score = penalty(mods);
    if (score < bestScore) { bestScore = score; best = mods.map((r) => r.slice()); }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) mods[y][x] = keep[y][x];
  }
  return best;
}

/**
 * The QR code as an SVG string: dark modules in `dark` on a `light` ground with a four-module quiet zone (keep the
 * light ground light: phone cameras read dark-on-light best, even on a dark page).
 * @param {string} text
 * @param {{ size?: number, dark?: string, light?: string, title?: string }} [opts]
 */
export function qrSvg(text, opts = {}) {
  const m = qrMatrix(text);
  const n = m.length + 8;
  const { size = 160, dark = '#000', light = '#fff', title = 'QR code' } = opts;
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${size}" height="${size}" role="img" aria-label="${esc(title)}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${esc(light)}"/><path d="${d}" fill="${esc(dark)}"/></svg>`;
}

/**
 * The QR code as text for a terminal: two rows per line with half blocks, light modules as full blocks so it reads on
 * a dark terminal (dark modules print as spaces), with a two-module quiet zone.
 * @param {string} text
 */
export function qrText(text) {
  const m = qrMatrix(text);
  const q = 2, n = m.length + q * 2;
  const at = (x, y) => { const xx = x - q, yy = y - q; return xx >= 0 && yy >= 0 && xx < m.length && yy < m.length && m[yy][xx]; };
  const lines = [];
  for (let y = 0; y < n; y += 2) {
    let s = '';
    for (let x = 0; x < n; x++) {
      const top = !at(x, y), bottom = y + 1 < n ? !at(x, y + 1) : true; // true = light
      s += top && bottom ? '█' : top ? '▀' : bottom ? '▄' : ' ';
    }
    lines.push(s);
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------------------------------------------------
// Holographic QR: rounded "liquid" modules, finder eyes drawn as rounded rings with a lit core, and a slow iridescent
// sheen that drifts with time and leans with tilt or the pointer, on a dark ground with a soft glow. The code is lit
// modules on a dark ground (an inverted code; phone cameras on iOS and Android read these). Brand-neutral: colours come
// from options or the CSS variables --qr-ground, --qr-sheen-1 to --qr-sheen-4 and --qr-core, else a neutral pearl.

/** The neutral sheen (a pale pearl) and ground used when neither options nor CSS variables give colours. */
export const QR_NEUTRAL = Object.freeze({ ground: '#07070b', sheen: Object.freeze(['#f2f4ff', '#c9d4ff', '#ead6ff', '#d2fff3']), core: '#ffffff' });
const QUIET = 4;
const SHEEN_PERIOD = 11000; // ms for one full drift of the sheen: slow, nowhere near 3 Hz
const SCAN_PERIOD = 7000; // ms for the shimmer band to cross the code once

/**
 * The geometry for a holographic code: the matrix, which modules belong to a finder eye or the cleared centre, and the
 * mark box in module units (null without a mark). A mark switches the code to level H; if the text is too long for H
 * at version 10 the code drops the mark and uses level M.
 * @param {string} text
 * @param {{ mark?: boolean, markSize?: number, ecl?: 'L' | 'M' | 'Q' | 'H' }} [opts]
 */
export function qrHoloModel(text, opts = {}) {
  let mark = !!opts.mark, m;
  if (mark) { try { m = qrMatrix(text, { ecl: 'H' }); } catch { mark = false; } }
  if (!m) m = qrMatrix(text, { ecl: opts.ecl ?? 'M' });
  const n = m.length;
  const eye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  let markBox = null;
  if (mark) {
    let k = Math.round(n * Math.min(0.3, Math.max(0.12, opts.markSize ?? 0.22)));
    if (k % 2 !== n % 2) k += 1;
    const o = (n - k) / 2;
    markBox = { x: o, y: o, size: k };
  }
  const cleared = (x, y) => !!markBox && x >= markBox.x && y >= markBox.y && x < markBox.x + markBox.size && y < markBox.y + markBox.size;
  const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n && m[y][x] && !eye(x, y) && !cleared(x, y);
  return { matrix: m, n, quiet: QUIET, ecl: mark ? 'H' : (opts.ecl ?? 'M'), markBox, on, eye, cleared };
}

const rr = (p, x, y, w, h, r) => {
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
};

/** Paths for one model at one unit size (px per module): the liquid modules, the eye rings and the eye cores. */
function holoPaths(model, u, o) {
  const P = typeof Path2D === 'function' ? Path2D : null;
  if (!P) throw new Error('drawHoloQr needs Path2D (a browser canvas)');
  const mods = new P(), rings = new P(), cores = new P();
  // Each module is a soft rounded square (most of its cell, so a camera samples it well); bridges to lit neighbours
  // melt runs and blocks together into "liquid" shapes with rounded outer corners.
  const { n, on } = model, r = u * 0.46, half = u / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!on(x, y)) continue;
    const cx = o + x * u + half, cy = o + y * u + half;
    rr(mods, cx - r, cy - r, r * 2, r * 2, u * 0.34);
    if (on(x + 1, y)) mods.rect(cx, cy - r, u, r * 2);
    if (on(x, y + 1)) mods.rect(cx - r, cy, r * 2, u);
    if (on(x + 1, y) && on(x, y + 1) && on(x + 1, y + 1)) mods.rect(cx, cy, u, u);
  }
  for (const [ex, ey] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    const x = o + ex * u, y = o + ey * u, i = u * 0.04;
    rr(rings, x + i, y + i, 7 * u - 2 * i, 7 * u - 2 * i, u * 1.7);
    rr(rings, x + u - i, y + u - i, 5 * u + 2 * i, 5 * u + 2 * i, u * 1.1);
    rr(cores, x + 2 * u + i, y + 2 * u + i, 3 * u - 2 * i, 3 * u - 2 * i, u * 0.8);
  }
  return { mods, rings, cores };
}

/** A CSS colour as [r, g, b] (0 to 255), read through a canvas so any CSS colour syntax works. */
function rgbOf(ctx, c) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim());
  if (m) {
    const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const cv = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : ctx.canvas.ownerDocument?.createElement('canvas');
  if (!cv) return [255, 255, 255];
  cv.width = cv.height = 1;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const lum = ([r, g, b]) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
/** WCAG contrast ratio of two [r, g, b] colours. */
export function qrContrast(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** Lifts a sheen colour toward white until it has at least `min` contrast with the ground, so any palette stays scannable. */
function lift(c, ground, min) {
  let out = c;
  for (let t = 0; t <= 1 && qrContrast(out, ground) < min; t += 0.05) out = c.map((v) => Math.round(v + (255 - v) * t));
  return out;
}
const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;

/** The colours in force for a host element: options first, then its CSS variables, then the neutral pearl. */
function resolveColours(ctx, host, opts) {
  const cs = host && typeof getComputedStyle === 'function' ? getComputedStyle(host) : null;
  const v = (name) => (cs ? cs.getPropertyValue(name).trim() : '');
  const sheenVars = [1, 2, 3, 4].map((i) => v(`--qr-sheen-${i}`)).filter(Boolean);
  const ground = rgbOf(ctx, opts.ground || v('--qr-ground') || QR_NEUTRAL.ground);
  const raw = opts.colors?.length ? opts.colors : sheenVars.length ? sheenVars : QR_NEUTRAL.sheen;
  const sheen = raw.map((c) => lift(rgbOf(ctx, c), ground, 7));
  const core = lift(rgbOf(ctx, opts.core || v('--qr-core') || QR_NEUTRAL.core), ground, 9);
  return { ground, sheen, core };
}

/** The sheen colour at position s (0 to 1, wraps) along the palette, blended smoothly. */
function sheenAt(sheen, s) {
  const k = sheen.length, f = (((s % 1) + 1) % 1) * k, i = Math.floor(f), t = f - i;
  const a = sheen[i % k], b = sheen[(i + 1) % k], e = t * t * (3 - 2 * t);
  return a.map((v, j) => Math.round(v + (b[j] - v) * e));
}

/**
 * Draws one frame of a holographic code into a 2D canvas context, filling `px` by `px` from the origin.
 * `phase` (0 to 1, wraps) moves the sheen; `tilt` ({ x, y }, each -1 to 1) leans it; `scan` (0 to 1, or null for none)
 * places the shimmer band; `mark` is an image (anything drawImage takes) drawn in the cleared centre.
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof qrHoloModel>} model
 * @param {{ px: number, phase?: number, tilt?: { x: number, y: number }, scan?: number | null, mark?: CanvasImageSource | null,
 *   colours?: { ground: number[], sheen: number[][], core: number[] }, glow?: boolean, host?: Element }} opts
 */
export function drawHoloQr(ctx, model, opts) {
  const px = opts.px, total = model.n + model.quiet * 2, u = px / total, o = model.quiet * u;
  const col = opts.colours ?? resolveColours(ctx, opts.host, opts);
  const tilt = opts.tilt ?? { x: 0, y: 0 };
  const phase = (opts.phase ?? 0.18) + tilt.x * 0.22;
  const key = `${px}`;
  if (!model._paths || model._paths.key !== key) model._paths = { key, ...holoPaths(model, u, o) };
  const { mods, rings, cores } = model._paths;
  ctx.save();
  ctx.clearRect(0, 0, px, px);
  // Ground, with a faint glow of the sheen in the middle (kept dim so the gaps stay dark).
  ctx.fillStyle = css(col.ground);
  ctx.fillRect(0, 0, px, px);
  if (opts.glow !== false) {
    const mid = sheenAt(col.sheen, phase + 0.5);
    const g = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px * 0.7);
    g.addColorStop(0, css(mid, 0.07)); g.addColorStop(1, css(mid, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, px, px);
  }
  // The sheen: a linear gradient across the code whose angle leans with tilt and whose colours drift with phase.
  const ang = -0.6 + tilt.y * 0.5 + Math.sin(phase * Math.PI * 2) * 0.12;
  const dx = Math.cos(ang) * px * 0.75, dy = Math.sin(ang) * px * 0.75;
  const grad = ctx.createLinearGradient(px / 2 - dx, px / 2 - dy, px / 2 + dx, px / 2 + dy);
  for (let i = 0; i <= 12; i++) grad.addColorStop(i / 12, css(sheenAt(col.sheen, i / 12 * 1.5 + phase)));
  // A soft glow under the modules (small, so light does not fill the gaps), then the modules and rings themselves.
  if (opts.glow !== false) { ctx.shadowColor = css(sheenAt(col.sheen, phase + 0.25), 0.45); ctx.shadowBlur = u * 0.55; }
  ctx.fillStyle = grad;
  ctx.fill(mods);
  ctx.fill(rings, 'evenodd');
  // The lit cores: the core colour (near white by default) with a brighter glow.
  if (opts.glow !== false) { ctx.shadowColor = css(col.core, 0.55); ctx.shadowBlur = u * 0.9; }
  ctx.fillStyle = css(col.core);
  ctx.fill(cores);
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  // The shimmer: a soft light band drifting down over the lit modules only.
  if (opts.scan != null) {
    const y = -px * 0.25 + (((opts.scan % 1) + 1) % 1) * px * 1.5;
    const b = ctx.createLinearGradient(0, y - px * 0.12, 0, y + px * 0.12);
    b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(0.5, 'rgba(255,255,255,0.32)'); b.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.clip(mods); ctx.fillStyle = b; ctx.fillRect(0, y - px * 0.12, px, px * 0.24); ctx.restore();
  }
  // The mark slot: a ground-coloured plate in the cleared centre, with the app's mark inside.
  if (model.markBox) {
    const { x, size } = model.markBox, mx = o + x * u, ms = size * u, pad = u * 0.45;
    ctx.fillStyle = css(col.ground);
    const plate = new Path2D(); rr(plate, mx + pad, mx + pad, ms - pad * 2, ms - pad * 2, u * 1.2);
    ctx.fill(plate);
    if (opts.mark) {
      const inset = ms * 0.3;
      try { ctx.drawImage(opts.mark, mx + inset, mx + inset, ms - inset * 2, ms - inset * 2); } catch { /* not loaded yet */ }
    }
  }
  ctx.restore();
}

/** Whether motion is off for this page: the OS setting, or maia-ui's comfort attributes on <html>. */
function motionOff() {
  const d = typeof document !== 'undefined' ? document.documentElement : null;
  if (d && (d.dataset.motion === 'reduce' || d.dataset.calm === 'on' || d.dataset.performance === 'on')) return true;
  if (d && d.dataset.motion === 'full') return false;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
const flashingOff = () => typeof document !== 'undefined' && document.documentElement.dataset.flashing === 'off';

/**
 * Puts a living holographic code into `host` (an empty element): a canvas sized `size` CSS px whose sheen drifts with
 * time and leans with the pointer or the phone's tilt. Under Reduce Motion, Calm visuals, Performance mode or
 * `still`, it draws one still frame. Returns { canvas, model, redraw, destroy }. Throws when the text is too long.
 * @param {HTMLElement} host
 * @param {string} text
 * @param {{ size?: number, label?: string | null, mark?: string | CanvasImageSource | true, markSize?: number, colors?: string[],
 *   ground?: string, core?: string, still?: boolean, scan?: boolean, glow?: boolean }} [opts]
 */
export function mountHoloQr(host, text, opts = {}) {
  const size = opts.size ?? 168, doc = host.ownerDocument;
  const model = qrHoloModel(text, { mark: !!opts.mark, markSize: opts.markSize });
  const canvas = doc.createElement('canvas');
  canvas.className = 'holo-qr-canvas';
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.style.display = 'block';
  if (opts.label !== null) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', opts.label ?? 'QR code'); }
  else canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let dpr = 1, px = size, colours = null, mark = null, raf = 0, last = 0, dead = false;
  const tilt = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const resize = () => {
    dpr = Math.min(3, Math.max(1, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)));
    px = Math.round(size * dpr);
    canvas.width = canvas.height = px;
    colours = resolveColours(ctx, host, opts);
  };
  const frame = (now) => {
    const still = opts.still || motionOff();
    const t = still ? 0 : now - t0;
    if (!still) { tilt.x += (aim.x - tilt.x) * 0.08; tilt.y += (aim.y - tilt.y) * 0.08; }
    drawHoloQr(ctx, model, {
      px, colours, mark, glow: opts.glow,
      phase: still ? 0.18 : 0.18 + t / SHEEN_PERIOD,
      tilt: still ? { x: 0, y: 0 } : tilt,
      scan: still || opts.scan === false || flashingOff() ? null : (t % SCAN_PERIOD) / SCAN_PERIOD,
    });
  };
  const loop = (now) => {
    raf = 0;
    if (dead || !canvas.isConnected) return;
    if (now - last >= 33) { last = now; frame(now); } // about 30 fps is plenty for a slow drift
    if (!(opts.still || motionOff())) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); last = 0; };
  const redraw = () => { resize(); last = 0; frame(typeof performance !== 'undefined' ? performance.now() : 0); kick(); };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    aim.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    aim.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onLeave = () => { aim.x = 0; aim.y = 0; };
  const onTilt = (e) => {
    if (e.gamma == null || e.beta == null) return;
    aim.x = Math.max(-1, Math.min(1, e.gamma / 30));
    aim.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  const win = doc.defaultView;
  win?.addEventListener('deviceorientation', onTilt);
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  mq?.addEventListener?.('change', redraw);
  const mo = typeof MutationObserver === 'function' ? new MutationObserver(redraw) : null;
  mo?.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-motion', 'data-calm', 'data-performance', 'data-flashing', 'data-theme'] });
  if (opts.mark) {
    if (typeof opts.mark === 'string') {
      const img = new Image();
      img.onload = () => { mark = img; redraw(); };
      img.src = opts.mark;
    } else if (opts.mark !== true) mark = opts.mark; // true: an empty slot (the app lays its own mark over it)
  }
  redraw();
  return {
    canvas, model, redraw,
    destroy() {
      dead = true; if (raf) cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave);
      win?.removeEventListener('deviceorientation', onTilt); mq?.removeEventListener?.('change', redraw); mo?.disconnect();
      canvas.remove();
    },
  };
}
