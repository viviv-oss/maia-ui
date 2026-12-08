// New in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui, 8 Dec 2026: a named set of small line glyphs, shared by ozo and Starfield, drawn by GlyphMark.
// From ozo src/ui/glyphs.tsx (16 by 16, the tag families, sounds and app places) and Starfield's Sites cards
// (sites/SiteCards.tsx, 48 by 48: cloud, gate, clock). Every glyph is shape data, no emoji and no pasted picture.
// LineGlyph draws one by name, in currentColor (or a tint); an unknown name draws the dot. The stroke is the set's
// own weight (1.4 units of 16), so a glyph reads the same at 9 and at 24 px.
import type { CSSProperties } from 'react';
import { GlyphMark, type GlyphPart } from './Glyph';

/** One named glyph: its parts on a square grid. */
export interface LineGlyphDef { grid: number; parts: readonly GlyphPart[] }

const g16 = (parts: GlyphPart[]): LineGlyphDef => ({ grid: 16, parts });
const g48 = (parts: GlyphPart[]): LineGlyphDef => ({ grid: 48, parts });

const SIXTEEN: Record<string, GlyphPart[]> = {
  dot: [{ el: 'circle', a: { cx: 8, cy: 8, r: 2.2 } }],
  spark: [{ el: 'path', a: { d: "M8 2v4M8 10v4M2 8h4M10 8h4" } }],
  wave: [{ el: 'path', a: { d: "M1.5 8c1.6-4 3.2-4 4.8 0s3.2 4 4.8 0 2.4-3 3.4-2" } }],
  saw: [{ el: 'path', a: { d: "M1.5 12 6 4v8l4.5-8v8L14.5 4" } }],
  square: [{ el: 'path', a: { d: "M1.5 11V5h4v6h4V5h5" } }],
  noise: [{ el: 'path', a: { d: "M1.5 9l1.5-3 1.5 5 1.5-7 1.5 6 1.5-4 1.5 5 1.5-6 1.5 4 1.5-2" } }],
  drop: [{ el: 'path', a: { d: "M8 2v9M4.5 7.5 8 11l3.5-3.5M3 14h10" } }],
  rise: [{ el: 'path', a: { d: "M2 13 13 3M8 3h5v5" } }],
  fall: [{ el: 'path', a: { d: "M2 3l11 10M8 13h5V8" } }],
  ring: [{ el: 'circle', a: { cx: 8, cy: 8, r: 5 } }],
  grid: [{ el: 'path', a: { d: "M2 5.5h12M2 10.5h12M5.5 2v12M10.5 2v12" } }],
  shard: [{ el: 'path', a: { d: "M8 1.5 13.5 9 7 14.5 2.5 6z" } }],
  moon: [{ el: 'path', a: { d: "M11 2.5a5.5 5.5 0 1 0 2.5 9A6 6 0 0 1 11 2.5z" } }],
  sun: [{ el: 'circle', a: { cx: 8, cy: 8, r: 2.6 } }, { el: 'path', a: { d: "M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" } }],
  eye: [{ el: 'path', a: { d: "M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" } }, { el: 'circle', a: { cx: 8, cy: 8, r: 1.8 } }],
  bolt: [{ el: 'path', a: { d: "M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" } }],
  tape: [{ el: 'circle', a: { cx: 5, cy: 8, r: 2.5 } }, { el: 'circle', a: { cx: 11, cy: 8, r: 2.5 } }, { el: 'path', a: { d: "M5 10.5h6" } }],
  glitch: [{ el: 'path', a: { d: "M2 4h5v3H4v3h6v-3h4M9 12h5" } }],
  floor: [{ el: 'path', a: { d: "M1.5 12.5h13M3 9.5h10M5 6.5h6" } }],
  star: [{ el: 'path', a: { d: "M8 2l1.8 3.9 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.5l.8-4.2L2 6.4l4.2-.5z" } }],
  // app glyphs
  play: [{ el: 'path', a: { d: "M5 3.5v9l7-4.5z" } }],
  pause: [{ el: 'path', a: { d: "M5 3.5v9M11 3.5v9" } }],
  library: [{ el: 'path', a: { d: "M2.5 2.5v11M6 2.5v11M9.5 3l3.5 10.5" } }],
  review: [{ el: 'path', a: { d: "M2.5 8.5 6 12l7.5-8" } }],
  credit: [{ el: 'circle', a: { cx: 8, cy: 8, r: 6 } }, { el: 'path', a: { d: "M10.2 6a2.6 2.6 0 1 0 0 4" } }],
  tag: [{ el: 'path', a: { d: "M2 2h6l6 6-6 6-6-6z" } }, { el: 'circle', a: { cx: 5.2, cy: 5.2, r: 1 } }],
  meld: [{ el: 'circle', a: { cx: 6, cy: 8, r: 4 } }, { el: 'circle', a: { cx: 10, cy: 8, r: 4 } }],
  agent: [{ el: 'rect', a: { x: 2.5, y: 4, width: 11, height: 8.5, rx: 2 } }, { el: 'path', a: { d: "M8 1.5V4M6 8h.01M10 8h.01" } }],
  song: [{ el: 'path', a: { d: "M6 12.5V3l7.5-1.5V11M6 12.5a2 2 0 1 1-2-2 2 2 0 0 1 2 2zM13.5 11a2 2 0 1 1-2-2 2 2 0 0 1 2 2z" } }],
  mixer: [{ el: 'path', a: { d: "M4 2v12M8 2v12M12 2v12M2.5 10h3M6.5 5h3M10.5 8h3" } }],
  web: [{ el: 'circle', a: { cx: 8, cy: 8, r: 6 } }, { el: 'path', a: { d: "M2 8h12M8 2c-2.4 2.2-2.4 9.8 0 12M8 2c2.4 2.2 2.4 9.8 0 12" } }],
  holo: [{ el: 'path', a: { d: "M8 1.5 14 5v6l-6 3.5L2 11V5zM8 1.5v13M2 5l12 6M14 5 2 11" } }],
  hardware: [{ el: 'rect', a: { x: 1.5, y: 4, width: 13, height: 8, rx: 1.5 } }, { el: 'circle', a: { cx: 5, cy: 8, r: 1.5 } }, { el: 'circle', a: { cx: 11, cy: 8, r: 1.5 } }],
  generate: [{ el: 'path', a: { d: "M8 2v3M8 11v3M2 8h3M11 8h3M4 4l2 2M10 10l2 2M4 12l2-2M10 6l2-2" } }],
  create: [{ el: 'path', a: { d: "M3 13l7-7 2 2-7 7H3zM10 6l1.5-1.5a1.4 1.4 0 0 1 2 2L12 8M3 3.5h3M4.5 2v3" } }],
  instruments: [{ el: 'path', a: { d: "M2 11.5c2-5 4-7 6-3.5s4 1.5 6-3.5M2 13.5h12" } }],
  tracker: [{ el: 'path', a: { d: "M2.5 2.5h11v11h-11zM6.5 2.5v11M10 2.5v11M2.5 6h11M2.5 9.5h11" } }],
  keys: [{ el: 'path', a: { d: "M2 3h12v10H2zM5.5 3v6M8 3v6M10.5 3v6M4.5 9h2M7 9h2M9.5 9h2M5.5 9v4M8 9v4M10.5 9v4" } }],
  tools: [{ el: 'path', a: { d: "M10 2.5a3 3 0 0 0-3.5 4L2.5 10.5l3 3 4-4a3 3 0 0 0 4-3.5l-2 2-2-.5-.5-2z" } }],
  projects: [{ el: 'path', a: { d: "M1.5 4.5h5l1.5 1.5h6.5v7.5h-13z" } }],
  tidy: [{ el: 'path', a: { d: "M3 13.5h10M5 13.5 6 6h4l1 7.5M7 6V2.5h2V6" } }],
  docs: [{ el: 'path', a: { d: "M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3M5.5 8h5M5.5 10.5h5" } }],
  setup: [{ el: 'circle', a: { cx: 8, cy: 8, r: 2.2 } }, { el: 'path', a: { d: "M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" } }],
  command: [{ el: 'path', a: { d: "M6 6V4.5A1.5 1.5 0 1 0 4.5 6H11.5A1.5 1.5 0 1 0 10 4.5v7a1.5 1.5 0 1 0 1.5-1.5h-7A1.5 1.5 0 1 0 6 11.5z" } }],
  home: [{ el: 'path', a: { d: "M2 7.5 8 2.5l6 5V14H2z" } }],
  folder: [{ el: 'path', a: { d: "M1.5 4.5h5l1.5 1.5h6.5v7.5h-13z" } }],
  search: [{ el: 'circle', a: { cx: 7, cy: 7, r: 4.5 } }, { el: 'path', a: { d: "M10.5 10.5 14 14" } }],
  close: [{ el: 'path', a: { d: "M3.5 3.5l9 9M12.5 3.5l-9 9" } }],
  plus: [{ el: 'path', a: { d: "M8 2.5v11M2.5 8h11" } }],
  // pops panel glyphs (7 Dec 2026): the pops and the panel's tools, in the same 16 px line style
  pop: [{ el: 'circle', a: { cx: 8, cy: 7.5, r: 5 } }, { el: 'path', a: { d: "M5.5 13.5 4 15M6.2 6.2a2 2 0 0 1 2-1.6" } }],
  capture: [{ el: 'circle', a: { cx: 8, cy: 8, r: 6 } }, { el: 'circle', a: { cx: 8, cy: 8, r: 2.4 } }, { el: 'path', a: { d: "M8 2v1.5" } }],
  punup: [{ el: 'path', a: { d: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9zM11.25 4.75h.01" } }],
  radio: [{ el: 'rect', a: { x: 1.5, y: 5.5, width: 13, height: 8, rx: 1.5 } }, { el: 'circle', a: { cx: 10.5, cy: 9.5, r: 2 } }, { el: 'path', a: { d: "M4 8.5h3M4 11h3M4.5 5.5 11 2" } }],
  loop: [{ el: 'path', a: { d: "M12.5 6A5 5 0 1 0 13 9.5M12.5 2.5V6H9" } }],
  market: [{ el: 'path', a: { d: "M2.5 6h11l-1 7.5h-9z" } }, { el: 'path', a: { d: "M5.5 6V4.5a2.5 2.5 0 0 1 5 0V6" } }],
  pin: [{ el: 'path', a: { d: "M6 2.5h4M7 2.5v4L4.5 9h7L9 6.5v-4M8 9v4.5" } }],
  pinned: [{ el: 'path', a: { d: "M6 2.5h4M7 2.5v4L4.5 9h7L9 6.5v-4M8 9v4.5" } }, { el: 'path', a: { d: "M5 6.5h6" } }],
  panel: [{ el: 'rect', a: { x: 1.5, y: 2.5, width: 13, height: 11, rx: 1.5 } }, { el: 'path', a: { d: "M10 2.5v11M11.5 5.5h1.5M11.5 8h1.5" } }],
};

/** Every named glyph. */
export const LINE_GLYPHS: Readonly<Record<string, LineGlyphDef>> = {
  ...Object.fromEntries(Object.entries(SIXTEEN).map(([k, v]) => [k, g16(v)])),
  // Sites (48 grid)
  cloud: g48([{ el: 'path', a: { d: 'M14 33 H35 A7 7 0 0 0 34 19 A10 10 0 0 0 15.5 20.5 A6.3 6.3 0 0 0 14 33 Z' } }]),
  gate: g48([{ el: 'path', a: { d: 'M24 7 L38 13 V26 C38 34 32 40 24 43 C16 40 10 34 10 26 V13 Z' } }, { el: 'path', a: { d: 'M17 25 L22 30 L31 19' } }]),
  clock: g48([{ el: 'circle', a: { cx: 24, cy: 24, r: 14 } }, { el: 'path', a: { d: 'M24 15 V24 L30 28' } }]),
};

/** The names, in the set's order. */
export const LINE_GLYPH_NAMES: readonly string[] = Object.keys(LINE_GLYPHS);

/** A glyph by name, or the dot. Pure. */
export const lineGlyph = (name: string): LineGlyphDef => LINE_GLYPHS[name] ?? LINE_GLYPHS.dot!;

export interface LineGlyphProps {
  name: string;
  /** CSS px. Default 14. */
  size?: number;
  /** Any CSS colour. Default currentColor. */
  tint?: string;
  /** Accessible name; leave out when words sit beside it (the glyph is then decorative). */
  label?: string;
  /** Stroke in CSS px. Default the set's weight at this size. */
  stroke?: number;
  className?: string;
  style?: CSSProperties;
}

export function LineGlyph({ name, size = 14, tint, label, stroke, className, style }: LineGlyphProps) {
  const d = lineGlyph(name);
  return (
    <GlyphMark parts={d.parts} grid={d.grid} size={size} look="line" tint={tint} detail stroke={stroke ?? (size * 1.4) / 16}
      label={label} className={['line-glyph', className].filter(Boolean).join(' ')} style={style} />
  );
}
