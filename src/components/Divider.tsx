// Divider is new in maia-ui (not in merope), on the hairlines between merope's panes @ snapshot/flow-engine (df1621e).
// Made 15 Dec 2026 for holo-arsenal's dock. A thin rule whose light follows the pointer along it and fades when the
// pointer leaves; a tone says the panel needs a look. Three looks: spotlight (a soft pool of light), lean (the gradient
// leans toward the pointer) and bead (a hairline with a glowing bead). A little opinionated, every colour, stop,
// thickness, glow and timing a CSS variable (docs/divider.md), so a brand restyles it without touching this file.
// Cheap: one shared pointermove listener for every divider, at most one write per frame, only CSS variables; still under
// reduced motion, calm or a coarse pointer (a static gradient).
import { useEffect, useRef, type CSSProperties } from 'react';

export type DividerLook = 'spotlight' | 'lean' | 'bead';
export type DividerTone = 'neutral' | 'attention' | 'live';

export interface DividerProps {
  /** How the light sits on the line. Default 'spotlight'. */
  look?: DividerLook;
  /** 'attention' tints it and breathes gently (something in the panel needs a look); 'live' tints it. */
  tone?: DividerTone;
  /** Follow the pointer (default true). Off, or under reduced motion, calm or touch: a still gradient. */
  follow?: boolean;
  /** How near (px, above or below) the pointer must be for the light to show. Default 96. */
  reach?: number;
  className?: string;
  style?: CSSProperties;
}

/** Where the light goes for a pointer at (x, y) and a line at `r`: its x along the line (0..1) and how bright (0..1). */
export function dividerLight(r: { left: number; top: number; width: number; height: number }, x: number, y: number, reach: number): { at: number; on: number } {
  if (r.width <= 0) return { at: 0.5, on: 0 };
  const at = Math.min(1, Math.max(0, (x - r.left) / r.width));
  const mid = r.top + r.height / 2;
  const off = Math.abs(y - mid);
  const outside = x < r.left - reach / 2 || x > r.left + r.width + reach / 2;
  const on = outside || off >= reach ? 0 : 1 - off / reach;
  return { at, on: Math.round(on * 1000) / 1000 };
}

// One listener for every divider on the page.
const live = new Set<{ el: HTMLElement; reach: number }>();
let frame = 0, px = -1e6, py = -1e6;
const still = () => typeof matchMedia === 'function' && (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches)
  || (typeof document !== 'undefined' && (document.documentElement.dataset.motion === 'reduce' || document.documentElement.dataset.calm === 'on'));
const paint = () => {
  frame = 0;
  const quiet = still();
  for (const d of live) {
    if (quiet) { d.el.style.setProperty('--divider-on', '0'); continue; }
    const { at, on } = dividerLight(d.el.getBoundingClientRect(), px, py, d.reach);
    d.el.style.setProperty('--divider-at', `${(at * 100).toFixed(2)}%`);
    d.el.style.setProperty('--divider-on', String(on));
  }
};
const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; if (!frame) frame = requestAnimationFrame(paint); };
const leave = () => { px = py = -1e6; if (!frame) frame = requestAnimationFrame(paint); };
function join(d: { el: HTMLElement; reach: number }) {
  if (!live.size) { addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', leave); }
  live.add(d);
}
function part(d: { el: HTMLElement; reach: number }) {
  live.delete(d);
  if (!live.size) { removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); if (frame) cancelAnimationFrame(frame); frame = 0; }
}

export function Divider({ look = 'spotlight', tone = 'neutral', follow = true, reach = 96, className, style }: DividerProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !follow) return;
    const d = { el, reach };
    join(d);
    return () => part(d);
  }, [follow, reach]);
  return (
    <div ref={ref} className={['divider', className].filter(Boolean).join(' ')} role="separator" aria-orientation="horizontal"
      data-look={look} data-tone={tone === 'neutral' ? undefined : tone} style={style} />
  );
}
