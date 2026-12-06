// Decode proof for the holographic QR (src/qr.js): renders every variant in headless Chrome or Brave (3 sizes, several
// sheen phases, tilts and shimmer positions, neutral and spectrum colours, with and without a centre mark, sharp and
// softened like a phone camera sees it), saves each as a PNG, then reads each PNG back and decodes it with jsQR.
// Every one must decode to the text it was made from. Run: bun run test:qr [--out DIR] [--browser PATH] [--draw '{"glow":false}' to try draw options]
// The browser runs headless with a throwaway profile, so it never opens a window or takes focus.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import jsQR from 'jsqr';
import { findBrowser, launch } from './cdp';

const ROOT = resolve(import.meta.dir, '..');
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const OUT = resolve(arg('--out') ?? join(tmpdir(), 'maia-qr-decode'));
const browser = findBrowser(arg('--browser'));
if (!browser) { console.error('qr-decode: no Chrome, Brave or Chromium found (pass --browser PATH or set CHROME_PATH)'); process.exit(2); }

const PAGE = `<!doctype html><meta charset="utf-8"><body style="background:#05050a"><pre id="out">pending</pre><script type="module">
import { qrHoloModel, drawHoloQr } from '/src/qr.js';
const TEXTS = ['https://box.tail0000.ts.net:5847/', 'https://box.tail0000.ts.net:1112/p/how-we-got-here?view=timeline#part-3'];
const PALETTES = { neutral: {}, spectrum: { colors: ['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a'], ground: '#05050a' } };
const SIZES = [252, 336, 504]; // device px: the default 168 px code on 1.5x, 2x and 3x screens
const FRAMES = [
  { phase: 0, tilt: { x: 0, y: 0 }, scan: null }, { phase: 0.18, tilt: { x: 0, y: 0 }, scan: 0.5 },
  { phase: 0.37, tilt: { x: 1, y: -1 }, scan: 0.2 }, { phase: 0.62, tilt: { x: -1, y: 1 }, scan: 0.8 },
  { phase: 0.85, tilt: { x: 0.5, y: 0.5 }, scan: null },
];
const markSvg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="none" stroke="#ffd59a" stroke-width="5"/><circle cx="24" cy="24" r="6" fill="#7cf3ff"/></svg>');
const EXTRA = JSON.parse(decodeURIComponent(location.hash.slice(1) || '{}'));
const mark = new Image(); mark.src = markSvg; await mark.decode();
const out = [];
for (const [ti, text] of TEXTS.entries()) for (const [pal, colours] of Object.entries(PALETTES)) for (const withMark of [false, true]) {
  const model = qrHoloModel(text, { mark: withMark, markSize: EXTRA.markSize });
  for (const size of SIZES) for (const [fi, f] of FRAMES.entries()) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d');
    drawHoloQr(ctx, model, { px: size, ...colours, ...f, mark: withMark ? mark : null, ...EXTRA });
    const name = 't' + ti + '-' + pal + '-' + (withMark ? 'mark' : 'plain') + '-' + size + '-f' + fi;
    out.push({ name, text, ecl: model.ecl, version: (model.n - 17) / 4, png: c.toDataURL('image/png') });
    // Softened, as a phone camera sees it through a little blur (sigma a fifth of a module).
    const s = document.createElement('canvas'); s.width = s.height = size;
    const sx = s.getContext('2d'); sx.filter = 'blur(' + (size / (model.n + 8) * (EXTRA.soft ?? 0.2)).toFixed(2) + 'px)'; sx.drawImage(c, 0, 0);
    out.push({ name: name + '-soft', text, ecl: model.ecl, version: (model.n - 17) / 4, png: s.toDataURL('image/png') });
  }
}
window.__qr = out;
</script>`;

const server = Bun.serve({
  port: 0, hostname: '127.0.0.1',
  fetch(req) {
    const p = new URL(req.url).pathname;
    if (p === '/') return new Response(PAGE, { headers: { 'content-type': 'text/html' } });
    if (p === '/src/qr.js') return new Response(readFileSync(join(ROOT, 'src/qr.js')), { headers: { 'content-type': 'text/javascript' } });
    return new Response('no', { status: 404 });
  },
});
const head = await launch(browser);
let items: { name: string; text: string; ecl: string; version: number; png: string }[];
try {
  await head.goto(`http://127.0.0.1:${server.port}/#${encodeURIComponent(arg('--draw') ?? '{}')}`);
  items = await head.eval(`(async () => { for (let i = 0; i < 600 && !window.__qr; i++) await new Promise((r) => setTimeout(r, 100)); return window.__qr ?? null; })()`);
} finally { await head.close(); server.stop(true); }
if (!items) { console.error('qr-decode: the page did not finish rendering'); process.exit(2); }

/** A minimal PNG reader for 8-bit RGBA or RGB, non-interlaced (what a canvas writes). */
function readPng(buf: Buffer) {
  let pos = 8, w = 0, h = 0, type = 0; const idat: Buffer[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), kind = buf.toString('ascii', pos + 4, pos + 8), body = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); type = body[9]!; if (body[8] !== 8 || body[12] !== 0) throw new Error('unsupported PNG'); }
    if (kind === 'IDAT') idat.push(body);
    pos += 12 + len;
  }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0; if (!bpp) throw new Error(`unsupported PNG colour type ${type}`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = new Uint8ClampedArray(w * h * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]!, line = new Uint8Array(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp]! : 0, b = prev[i]!, c = i >= bpp ? prev[i - bpp]! : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      line[i] = (line[i]! + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0)) & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) px[(y * w + x) * 4 + k] = k < bpp ? line[x * bpp + k]! : 255;
    prev = line;
  }
  return { w, h, px };
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
// zbarimg (brew install zbar) is the second decoder when it is installed; -Stest-inverted lets it read lit-on-dark codes.
const zbar = ['/opt/homebrew/bin/zbarimg', '/usr/local/bin/zbarimg', '/usr/bin/zbarimg'].find((p) => existsSync(p));
let bad = 0, jsBad = 0, zbBad = 0;
const rows: string[] = [];
for (const it of items) {
  const file = join(OUT, `${it.name}.png`);
  writeFileSync(file, Buffer.from(it.png.split(',')[1]!, 'base64'));
  const { w, h, px } = readPng(readFileSync(file));
  const js = jsQR(px, w, h, { inversionAttempts: 'attemptBoth' })?.data === it.text;
  const zb = zbar ? Bun.spawnSync([zbar, '-q', '--raw', '-Stest-inverted', file]).stdout.toString().trim() === it.text : null;
  if (!js) jsBad++;
  if (zb === false) zbBad++;
  const ok = js && zb !== false;
  if (!ok) bad++;
  rows.push(`${ok ? 'ok  ' : 'FAIL'} ${it.name.padEnd(36)} v${it.version} ${it.ecl}  jsQR ${js ? 'ok' : 'no'}${zb === null ? '' : `  zbar ${zb ? 'ok' : 'no'}`}`);
}
console.log(rows.join('\n'));
console.log(`\n${items.length - bad} of ${items.length} decode with ${zbar ? 'both jsQR and zbarimg' : 'jsQR (zbarimg not installed)'}: jsQR ${items.length - jsBad}/${items.length}${zbar ? `, zbarimg ${items.length - zbBad}/${items.length}` : ''} (PNGs in ${OUT})`);
process.exit(bad ? 1 : 0);
