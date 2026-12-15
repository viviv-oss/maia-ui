// maia-ui OrbitView: voices around the listener, seen from above. Built here (not in Merope) in its style; split out of
// Controls.tsx (15 Dec 2026, docs/PARADIGM.md). Style source merope src/styles/prefs.css @ snapshot/flow-engine (df1621e).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from '../../components/Effects';

export interface OrbitDot {
  id: string;
  label: string;
  /** -1..1 from left to right. */
  x: number;
  /** -1..1 from front (-1, drawn up) to back (+1). */
  z: number;
  /** -1..1 height, shown as dot size and opacity. Default 0. */
  y?: number;
  /** Any canvas colour or `var(--token)`. Default: the theme's clip palette (`--track-N`), then `--accent`. */
  color?: string;
}

export interface OrbitViewProps {
  /** Accessible name; the dots are listed after it, e.g. "Space: lead left front, pad right back". */
  label: string;
  /** Polled every animation frame while on screen (once per prop change when still). */
  dots: () => readonly OrbitDot[];
  /** Draw once per prop change, no animation loop. Reduce Motion does the same. */
  still?: boolean;
  /** Width and height in px. Default 120. */
  size?: number;
  /** Small text under the view, e.g. "Equal-power fallback: CPU high". */
  caption?: string;
}

export interface OrbitPoint {
  /** Pixel position from the top-left of the view. */
  x: number;
  y: number;
  /** Dot radius in px. */
  r: number;
  /** 0..1 opacity. */
  alpha: number;
}

const clampUnit = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : 0);

/** The room's radius inside a view of `size` px (a margin keeps the largest dot inside). */
export const orbitRoom = (size: number) => size / 2 - Math.max(6, size * 0.08);

/** Where a dot sits in a top-down view of `size` px: front is up, the listener in the centre. x and z are clamped to
 *  -1..1 and then to the room's circle; y (height) grows the dot and brightens it. */
export function orbitPoint(dot: Pick<OrbitDot, 'x' | 'z' | 'y'>, size: number): OrbitPoint {
  let x = clampUnit(dot.x);
  let z = clampUnit(dot.z);
  const m = Math.hypot(x, z);
  if (m > 1) {
    x /= m;
    z /= m;
  }
  const h = clampUnit(dot.y ?? 0);
  const c = size / 2;
  const room = orbitRoom(size);
  const base = Math.max(2.5, size * 0.035);
  return { x: c + x * room, y: c + z * room, r: base * (1 + 0.35 * h), alpha: 0.7 + 0.3 * h };
}

/** A dot in words for screen readers: "lead left front", "pad centre", "bass right back above". */
export function orbitWords(dot: OrbitDot): string {
  const x = clampUnit(dot.x), z = clampUnit(dot.z), h = clampUnit(dot.y ?? 0);
  const parts = [x < -0.25 ? 'left' : x > 0.25 ? 'right' : '', z < -0.25 ? 'front' : z > 0.25 ? 'back' : ''].filter(Boolean);
  if (!parts.length) parts.push('centre');
  if (h > 0.5) parts.push('above');
  else if (h < -0.5) parts.push('below');
  return `${dot.label} ${parts.join(' ')}`;
}

const orbitLabel = (label: string, dots: readonly OrbitDot[]) => `${label}: ${dots.length ? dots.map(orbitWords).join(', ') : 'no voices'}`;

/** Where each voice sits around the listener, seen from above: a room circle, a head with its nose to the front (up)
 *  and a dot per voice by x/z, sized and lit by height. `dots` is polled every frame while on screen; with Reduce
 *  Motion or `still` it is drawn once per prop change. Drawn on a canvas in the page's own colours; role="img" with
 *  the dots in words, updated at most once a second. */
export function OrbitView({ label, dots, still = false, size = 120, caption }: OrbitViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [aria, setAria] = useState(() => orbitLabel(label, dots()));

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    const css = getComputedStyle(c);
    const tok = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const colour = (v: string) => (v.startsWith('var(') ? tok(v.slice(4, -1).split(',')[0].trim(), tok('--accent', '#8fb3ff')) : v);
    const ink = tok('--ink-dim', 'rgba(246, 246, 243, 0.58)');
    const faint = tok('--ink-faint', 'rgba(246, 246, 243, 0.34)');
    const line = tok('--hairline', 'rgba(255, 255, 255, 0.14)');
    const soft = tok('--hairline-soft', 'rgba(255, 255, 255, 0.075)');
    const accent = tok('--accent', '#8fb3ff');
    const half = size / 2, room = orbitRoom(size), head = Math.max(4, size * 0.055);

    const draw = (list: readonly OrbitDot[]) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.globalAlpha = 1;
      g.lineWidth = 1;
      g.fillStyle = 'rgba(255, 255, 255, 0.02)';
      g.strokeStyle = line;
      g.beginPath();
      g.arc(half, half, room, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = soft;
      g.beginPath();
      g.arc(half, half, room / 2, 0, Math.PI * 2);
      g.moveTo(half, half - room);
      g.lineTo(half, half + room);
      g.moveTo(half - room, half);
      g.lineTo(half + room, half);
      g.stroke();
      // the listener: a head with its nose to the front (up)
      g.fillStyle = faint;
      g.beginPath();
      g.moveTo(half - head * 0.45, half - head * 0.8);
      g.lineTo(half, half - head * 1.7);
      g.lineTo(half + head * 0.45, half - head * 0.8);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 1.25;
      g.beginPath();
      g.arc(half, half, head, 0, Math.PI * 2);
      g.stroke();
      list.forEach((d, i) => {
        const p = orbitPoint(d, size);
        g.globalAlpha = p.alpha;
        g.fillStyle = d.color ? colour(d.color) : tok(`--track-${i % 12}`, accent);
        g.beginPath();
        g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        g.fill();
      });
      g.globalAlpha = 1;
    };

    const first = dots();
    draw(first);
    setAria(orbitLabel(label, first));
    if (still || reduced) return;

    let raf = 0, on = true, said = performance.now();
    const tick = (now: number) => {
      raf = 0;
      if (!on) return;
      const list = dots();
      draw(list);
      if (now - said >= 1000) {
        said = now;
        setAria(orbitLabel(label, list));
      }
      raf = requestAnimationFrame(tick);
    };
    const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => {
      on = e?.isIntersecting ?? true;
      if (on && !raf) raf = requestAnimationFrame(tick);
    });
    seen?.observe(c);
    raf = requestAnimationFrame(tick);
    return () => {
      on = false;
      seen?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [dots, still, reduced, size, label]);

  return (
    <figure className="orbit-view" style={{ '--orbit-size': `${size}px` } as CSSProperties}>
      <canvas ref={canvas} className="orbit-canvas" role="img" aria-label={aria} width={size} height={size} />
      {caption ? <figcaption className="orbit-caption">{caption}</figcaption> : null}
    </figure>
  );
}
