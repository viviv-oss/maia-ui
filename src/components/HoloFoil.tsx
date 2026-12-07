// New in maia-ui (not in merope @ snapshot/flow-engine), 7 Dec 2026.
// HoloFoil: an opt-in holo foil surface for a card, in the family of the holographic QR. New in maia-ui (7 Dec 2026).
// A rainbow foil that slides with the pointer (or a finger, or keyboard focus), a soft glare, a gentle lean. The foil is
// CSS (layered gradients, always there) plus an optional light WebGL shader (one shared context for every card, drawn only
// while a card is being aimed at, copied into the card's own 2D canvas), so a board of cards costs nothing while idle.
// Reduce Motion and Performance mode get one still foil: no lean, no shader, no animation. Brand-neutral: the foil's
// hues are its own; strength and tilt are props. Docs: docs/holo-foil.md.
import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { comfortMotionReduced, comfortPerformance, subscribeComfort } from '../theme/comfort';
import { foilFromPoint, foilMode, foilTarget, getFoilRenderer, type FoilMode, type FoilPoint } from './foilMath';

const reducedNow = () => comfortMotionReduced();
const perfNow = () => comfortPerformance();
const sub = (f: () => void) => subscribeComfort(() => f());

export interface HoloFoilProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  children?: ReactNode;
  /** Draw the foil at all. Off renders the plain surface with nothing added (default true). */
  enabled?: boolean;
  /** Use the WebGL shader for the foil's pattern. Off, or no WebGL: the CSS foil alone (default true). */
  shader?: boolean;
  /** How strong the foil shows, 0 to 1 (default 0.55). */
  strength?: number;
  /** Largest lean in degrees at the edge (default 6). 0 holds it flat. */
  tilt?: number;
  /** The element drawn (default div). */
  as?: 'div' | 'section' | 'article' | 'li';
  /** Overrides the system and Comfort Reduce Motion and Performance settings (tests, previews). */
  mode?: FoilMode;
  className?: string;
  style?: CSSProperties;
}

export function HoloFoil({ children, enabled = true, shader = true, strength = 0.55, tilt = 6, as: As = 'div', mode, className, style, ...rest }: HoloFoilProps) {
  const reduced = useSyncExternalStore(sub, reducedNow, () => false);
  const perf = useSyncExternalStore(sub, perfNow, () => false);
  const m = mode ?? foilMode({ enabled, reduced, performance: perf });
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg = useRef({ shader, tilt });
  cfg.current = { shader, tilt };

  useEffect(() => {
    const el = host.current;
    if (!el || m === 'off') return;
    const cv = canvas.current;
    const paint = (p: FoilPoint) => { if (cv && cfg.current.shader) getFoilRenderer()?.draw(cv, p); };
    const write = (p: FoilPoint) => {
      el.style.setProperty('--hf-x', p.x.toFixed(4));
      el.style.setProperty('--hf-y', p.y.toFixed(4));
      el.style.setProperty('--hf-on', p.on.toFixed(4));
      el.style.setProperty('--hf-rx', `${(p.rx).toFixed(2)}deg`);
      el.style.setProperty('--hf-ry', `${(p.ry).toFixed(2)}deg`);
    };
    const rest: FoilPoint = { x: 0.5, y: 0.5, on: 0, rx: 0, ry: 0 };
    write(rest);
    if (m === 'still') {
      // One still foil: the shader (if any) is drawn once at a fixed angle; nothing listens.
      if (cv && cfg.current.shader) { sizeTo(cv, el); paint({ x: 0.32, y: 0.28, on: 0.5, rx: 0, ry: 0 }); }
      return;
    }
    let cur = rest, aim = rest, raf = 0, drawn = false;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (cv) { sizeTo(cv, el); drawn = false; kick(); } }) : null;
    ro?.observe(el);
    const frame = () => {
      raf = 0;
      const next = foilTarget(cur, aim);
      cur = next.p;
      write(cur);
      if (!drawn || !next.settled) { paint(cur); drawn = true; }
      if (!next.settled) raf = requestAnimationFrame(frame);
    };
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    const point = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !(e.buttons || e.pressure > 0)) return;
      aim = { ...foilFromPoint(el.getBoundingClientRect(), e.clientX, e.clientY, cfg.current.tilt), on: 1 };
      kick();
    };
    const leave = () => { aim = rest; kick(); };
    const focusIn = (e: FocusEvent) => {
      const t = e.target as Element | null;
      let vis = true; try { vis = !!t && t.matches(':focus-visible'); } catch { /* old engines: treat as visible */ }
      if (vis) { aim = { x: 0.3, y: 0.25, on: 0.7, rx: 0, ry: 0 }; kick(); }
    };
    const focusOut = (e: FocusEvent) => { if (!el.contains(e.relatedTarget as Node | null)) leave(); };
    if (cv) sizeTo(cv, el);
    el.addEventListener('pointerenter', point);
    el.addEventListener('pointermove', point);
    el.addEventListener('pointerdown', point);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointercancel', leave);
    el.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') leave(); });
    el.addEventListener('focusin', focusIn);
    el.addEventListener('focusout', focusOut);
    kick();
    return () => {
      cancelAnimationFrame(raf); ro?.disconnect();
      el.removeEventListener('pointerenter', point); el.removeEventListener('pointermove', point); el.removeEventListener('pointerdown', point);
      el.removeEventListener('pointerleave', leave); el.removeEventListener('pointercancel', leave);
      el.removeEventListener('focusin', focusIn); el.removeEventListener('focusout', focusOut);
    };
  }, [m]);

  const vars = { '--hf-strength': String(Math.min(1, Math.max(0, strength))), ...style } as CSSProperties;
  return (
    <As ref={host as never} className={['holo-foil', className].filter(Boolean).join(' ')} data-holo={m} data-holo-shader={m !== 'off' && shader ? 'on' : undefined} style={vars} {...rest}>
      {children}
      {m !== 'off' ? <>
        {shader ? <canvas ref={canvas} className="holo-foil-fx" aria-hidden="true" /> : null}
        <span className="holo-foil-sheen" aria-hidden="true" />
        <span className="holo-foil-glare" aria-hidden="true" />
      </> : null}
    </As>
  );
}

/** Backing store for the shader canvas: the card's size at up to 1.25x, never over 512 px a side (it is a soft pattern). */
function sizeTo(cv: HTMLCanvasElement, el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const k = Math.min(1.25, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
  const s = Math.min(1, 512 / Math.max(1, r.width * k, r.height * k));
  const w = Math.max(1, Math.round(r.width * k * s)), h = Math.max(1, Math.round(r.height * k * s));
  if (cv.width !== w) cv.width = w;
  if (cv.height !== h) cv.height = h;
}
