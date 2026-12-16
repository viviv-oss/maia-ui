// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). Added 16 Dec 2026 for ozo's
// satas (a saturation plugin whose drive runs on a battery that sags under load); drawn first as a stand-in in the
// design pass ozo-grit-page, then ozo-satas-page.
// BatteryCell: a small read-only battery. The charge is the fill (green, amber when low, red when nearly flat), and the
// rail now (what the battery holds under load, at most the charge) is a bright line that dips as it sags. Upright or
// lying down. It draws what it is given and does no DSP.
import type { CSSProperties } from 'react';

/* Pure helpers (tested) */

/** How full a charge reads: the fill's colour. */
export type BatteryLevel = 'full' | 'low' | 'flat';
export const batteryLevel = (charge: number): BatteryLevel => (charge > 0.5 ? 'full' : charge > 0.2 ? 'low' : 'flat');
const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** The cell's inner box (inside the outline) and where the fill ends and the rail line sits, in px from the cell's
 *  origin. Upright: the fill rises from the bottom; lying down: it grows from the left, the terminal on the right. */
export function batteryGeometry(charge: number, rail: number, length: number, thickness: number, flat: boolean) {
  const c = clamp01(charge), r = Math.min(c, clamp01(rail));
  const pad = 3, cap = 5;
  if (flat) {
    const inner = { x: pad, y: pad, w: length - cap - 2 * pad, h: thickness - 2 * pad };
    return { inner, fill: { x: inner.x, y: inner.y, w: inner.w * c, h: inner.h }, railAt: inner.x + inner.w * r, cap };
  }
  const inner = { x: pad, y: cap + pad, w: thickness - 2 * pad, h: length - cap - 2 * pad };
  const fh = inner.h * c;
  return { inner, fill: { x: inner.x, y: inner.y + inner.h - fh, w: inner.w, h: fh }, railAt: inner.y + inner.h * (1 - r), cap };
}

export interface BatteryCellProps {
  /** Spoken name; default "Battery N %, rail N %". */
  label?: string;
  /** The charge, 0..1 (the fill). */
  charge: number;
  /** The rail now, 0..1 of full (the line; held at or under the charge). */
  rail: number;
  /** Lying down (terminal on the right) instead of upright. */
  flat?: boolean;
  /** Along the cell, px (default 84). */
  length?: number;
  /** Across the cell, px (default 30). */
  thickness?: number;
  /** The glow on the rail line (default on; off for a Plain look). */
  glow?: boolean;
  className?: string;
  style?: CSSProperties;
}

const LEVEL_COLOUR: Record<BatteryLevel, string> = { full: 'var(--meter-low)', low: 'var(--warn)', flat: 'var(--error)' };

export function BatteryCell({ label, charge, rail, flat = false, length = 84, thickness = 30, glow = true, className, style }: BatteryCellProps) {
  const L = Math.max(24, length), T = Math.max(10, thickness);
  const W = flat ? L : T, H = flat ? T : L;
  const g = batteryGeometry(charge, rail, L, T, flat);
  const level = batteryLevel(clamp01(charge));
  const tone = LEVEL_COLOUR[level];
  const name = label ?? `Battery ${Math.round(clamp01(charge) * 100)} %, rail ${Math.round(Math.min(clamp01(charge), clamp01(rail)) * 100)} %`;
  return (
    <svg className={`battery-cell${glow ? ' battery-cell-glow' : ''}${className ? ` ${className}` : ''}`} width={W} height={H} viewBox={`0 0 ${W} ${H}`}
      role="img" aria-label={name} data-level={level} style={{ ...style, ['--battery-cell-tone' as string]: tone }}>
      {flat
        ? <rect className="battery-cell-cap" x={W - g.cap} y={H / 2 - 5} width={g.cap - 1} height={10} rx={1.5} />
        : <rect className="battery-cell-cap" x={W / 2 - 6} y={0} width={12} height={g.cap} rx={1.5} />}
      <rect className="battery-cell-body" x={0.5} y={flat ? 0.5 : g.cap - 0.5} width={flat ? W - g.cap - 1 : W - 1} height={flat ? H - 1 : H - g.cap} rx={5} />
      <rect className="battery-cell-fill" x={g.fill.x} y={g.fill.y} width={Math.max(0, g.fill.w)} height={Math.max(0, g.fill.h)} rx={3} />
      {flat
        ? <line className="battery-cell-rail" x1={g.railAt} x2={g.railAt} y1={g.inner.y} y2={g.inner.y + g.inner.h} />
        : <line className="battery-cell-rail" x1={g.inner.x} x2={g.inner.x + g.inner.w} y1={g.railAt} y2={g.railAt} />}
    </svg>
  );
}
