// GlyphMark is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui (not in Merope), 6 Dec 2026. GlyphMark: a tiny one-idea icon drawn from shape data the app passes in,
// in one of three looks: 'line' (strokes in one tint), 'duo' (two tones: tinted fills under the main strokes, the
// back layers in the ink) and 'hub' (the glyph inside a small ring, like a reel seen through a cassette window; the
// ring can turn while something plays, and stands still under Reduce Motion). Brand-neutral: the shapes and the tint
// are the app's; maia-ui only draws them. Stroke widths are optical (about 1.5 px at 16 px, 2.3 px at 64 px), and fine
// detail is dropped below 24 px, so every glyph still reads as one clear shape at 16 and 22 px.
import { createElement, type CSSProperties, type ReactElement } from 'react';
import { useReducedMotion } from './Effects';

/** One shape of a glyph, on a square grid (48 by default). */
export interface GlyphPart {
  el: 'path' | 'circle' | 'rect' | 'line' | 'ellipse' | 'polyline';
  /** Geometry only (d, cx, cy, r, x, y, width, height, rx, transform...). Colour comes from the look. */
  a: Record<string, string | number>;
  /** A solid dot or block instead of a stroke. */
  fill?: boolean;
  /** Fine detail: dropped below `detailFrom` px. */
  detail?: boolean;
  /** A fainter back layer, 0..1. In 'duo' it is drawn in the second tone. */
  dim?: number;
}

export type GlyphLook = 'line' | 'duo' | 'hub';
export const GLYPH_LOOKS: readonly GlyphLook[] = ['line', 'duo', 'hub'];

export interface GlyphMarkProps {
  parts: readonly GlyphPart[];
  /** CSS px (square). Default 22. */
  size?: number;
  look?: GlyphLook;
  /** The glyph's colour: any CSS colour or var(). Default currentColor. */
  tint?: string;
  /** The second tone ('duo' back layers, the 'hub' ring). Default currentColor. */
  ink?: string;
  /** The grid the parts are drawn on. Default 48. */
  grid?: number;
  /** Show detail parts: default when size >= detailFrom. */
  detail?: boolean;
  /** Default 24. */
  detailFrom?: number;
  /** Stroke width in CSS px at this size. Default glyphStrokePx(size). */
  stroke?: number;
  /** 'hub' only: the ring turns (something is playing). Still under Reduce Motion. */
  spin?: boolean;
  /** Pin Reduce Motion (tests, previews). */
  reducedMotion?: boolean;
  /** Accessible name; leave out when a visible name sits beside it (the glyph is then decorative). */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Optical stroke in CSS px for a glyph drawn at `size` px: 1.5 at 16, 1.6 at 22, 1.75 at 32, 2.3 at 64. Pure. */
export function glyphStrokePx(size: number): number {
  const s = Math.max(8, size);
  return Math.round((1.3 + Math.sqrt(s) * 0.05 + s * 0.008) * 100) / 100;
}

/** The parts drawn at a size: detail parts dropped below `detailFrom` (unless `detail` forces them). Pure. */
export function glyphVisibleParts(parts: readonly GlyphPart[], size: number, detail?: boolean, detailFrom = 24): GlyphPart[] {
  const show = detail ?? size >= detailFrom;
  return parts.filter((p) => show || !p.detail);
}

const CLOSED = new Set<GlyphPart['el']>(['circle', 'rect', 'ellipse']);
const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
const attrs = (a: GlyphPart['a']) => Object.fromEntries(Object.entries(a).map(([k, v]) => [camel(k), v]));

/** Draw the parts in a look. Returns SVG children (no <svg>), so an app can place a glyph inside its own SVG. */
export function glyphShapes(parts: readonly GlyphPart[], look: Exclude<GlyphLook, 'hub'>, tint: string, ink: string): ReactElement[] {
  const out: ReactElement[] = [];
  parts.forEach((p, i) => {
    const a = attrs(p.a);
    const back = p.dim != null && p.dim < 0.9;
    if (look === 'line') {
      out.push(createElement(p.el, {
        key: i, ...a, ...(p.fill ? { fill: tint, stroke: 'none' } : { stroke: tint }),
        ...(back ? { opacity: Math.max(p.dim!, 0.45) } : {}),
      }));
      return;
    }
    // duo: the main shapes in the tint with a soft tinted body under closed ones; back layers in the ink.
    const colour = back ? ink : tint;
    if (!p.fill && !back && CLOSED.has(p.el)) out.push(createElement(p.el, { key: `${i}b`, ...a, fill: tint, stroke: 'none', opacity: 0.3 }));
    out.push(createElement(p.el, {
      key: i, ...a, ...(p.fill ? { fill: colour, stroke: 'none' } : { stroke: colour }),
      ...(back ? { opacity: 0.6 } : {}),
    }));
  });
  return out;
}

/** A tiny one-idea icon from shape data, in one of three looks. */
export function GlyphMark({
  parts, size = 22, look = 'line', tint = 'currentColor', ink = 'currentColor', grid = 48, detail, detailFrom = 24, stroke,
  spin = false, reducedMotion, label, className, style,
}: GlyphMarkProps) {
  const osReduced = useReducedMotion();
  const still = reducedMotion ?? osReduced;
  const shown = glyphVisibleParts(parts, size, detail, detailFrom);
  const px = stroke ?? glyphStrokePx(size);
  const unit = grid / size; // grid units per CSS px
  const c = grid / 2;
  const common = {
    className: ['glyph-mark', className].filter(Boolean).join(' '),
    width: size, height: size, viewBox: `0 0 ${grid} ${grid}`, fill: 'none',
    strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
    role: label ? 'img' : undefined, 'aria-label': label, 'aria-hidden': label ? undefined : true,
    'data-look': look, 'data-spin': look === 'hub' && spin && !still ? '' : undefined, style,
  };
  if (look !== 'hub') {
    return <svg {...common} strokeWidth={px * unit}>{glyphShapes(shown, look, tint, ink)}</svg>;
  }
  // hub: a ring (the window), a dark well inside it, a tick on the ring that turns, the glyph scaled into the well.
  const k = 0.6;
  const ring = c - px * unit * 0.6;
  const tick = (
    <g>
      <path d={`M${c} ${c - ring} v${ring * 0.26}`} stroke={tint} strokeWidth={px * unit} />
      {spin && !still ? <animateTransform attributeName="transform" type="rotate" from={`0 ${c} ${c}`} to={`360 ${c} ${c}`} dur="4s" repeatCount="indefinite" /> : null}
    </g>
  );
  return (
    <svg {...common} strokeWidth={px * unit}>
      <circle cx={c} cy={c} r={ring} fill="rgba(0, 0, 0, 0.35)" stroke={ink} strokeOpacity={0.4} strokeWidth={px * unit * 0.8} />
      {tick}
      <g transform={`translate(${c * (1 - k)} ${c * (1 - k)}) scale(${k})`} strokeWidth={(px * unit) / k}>
        {glyphShapes(glyphVisibleParts(parts, size * k, detail, detailFrom), 'line', tint, ink)}
      </g>
    </svg>
  );
}
