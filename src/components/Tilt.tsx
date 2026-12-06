// TiltCard: a tile that leans toward the pointer in 3D (perspective, a little lift and shadow) and springs back when
// the pointer leaves. New in maia-ui (no Merope source); the shadow and easing tokens are merope's (src/styles/base.css
// @ snapshot/flow-engine, df1621e). Brand-neutral: it draws no colour of its own. Apps layer their own look on top
// through the CSS variables it writes (--tilt-x, --tilt-y, --tilt-on) or the onTilt hook (a shader, a glare).
//
// Mouse: tilts while hovered. Touch: tilts while a finger drags across it (the page can still scroll vertically).
// Keyboard: when focus is inside it (or inside `focusRoot`) and was reached by keyboard, it holds a gentle fixed tilt.
// Reduce Motion: no tilt and no lift; onTilt still reports active/inactive so a static highlight can show instead.
//
// The spring runs on requestAnimationFrame only while the tile is moving, and writes to the element's style directly,
// so a page full of tiles costs nothing while idle and React never re-renders per frame.

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useReducedMotion } from './Effects';

export type TiltSource = 'pointer' | 'touch' | 'focus' | 'none';

export interface TiltState {
  /** Pointer across the tile, 0 (left) to 1 (right); 0.5 when centred or idle. */
  x: number;
  /** Pointer down the tile, 0 (top) to 1 (bottom). */
  y: number;
  /** Rotation about the X axis in degrees (positive leans the top away). */
  rx: number;
  /** Rotation about the Y axis in degrees (positive leans the right side away). */
  ry: number;
  /** 0 at rest, 1 fully engaged; springs like the angles. */
  on: number;
  /** True while hovered, dragged or keyboard-focused (the target, not the springing value). */
  active: boolean;
  source: TiltSource;
  /** True when Reduce Motion is on (angles stay 0). */
  still: boolean;
}

export interface Rect { left: number; top: number; width: number; height: number }

/** Where a point sits on a rect (0..1, clamped) and the tilt that leans the tile toward it. */
export function tiltFromPoint(rect: Rect, px: number, py: number, max = 12): { x: number; y: number; rx: number; ry: number } {
  const x = Math.min(1, Math.max(0, (px - rect.left) / (rect.width || 1)));
  const y = Math.min(1, Math.max(0, (py - rect.top) / (rect.height || 1)));
  // Toward the pointer: pointer at the top edge tips the top toward the viewer (rx negative), at the right edge the right.
  return { x, y, rx: +((0.5 - y) * 2 * max).toFixed(3), ry: +((x - 0.5) * 2 * max).toFixed(3) };
}

export interface Spring { v: number; vel: number }

/** One step of a damped spring toward `target` (semi-implicit Euler). Stiffness k, damping c, dt in seconds. */
export function springStep(s: Spring, target: number, dt: number, k = 180, c = 16): Spring {
  const step = Math.min(dt, 1 / 30);
  const vel = s.vel + (-(s.v - target) * k - s.vel * c) * step;
  return { v: s.v + vel * step, vel };
}

/** True once every spring is within `eps` of its target and nearly still. */
export const springsSettled = (springs: Spring[], targets: number[], eps = 0.01) =>
  springs.every((s, i) => Math.abs(s.v - targets[i]!) < eps && Math.abs(s.vel) < eps * 10);

export interface TiltCardProps {
  children: ReactNode;
  /** Largest lean in degrees at the tile's edge (default 12). */
  max?: number;
  /** Lift toward the viewer while engaged, in px (default 6). */
  lift?: number;
  /** Fixed lean while keyboard-focused, [rx, ry] degrees (default [-4, 6]). */
  focusTilt?: readonly [number, number];
  /** Listen for keyboard focus on this element instead of the tile itself (e.g. the card the tile sits in). */
  focusRoot?: RefObject<HTMLElement | null>;
  /** Holds the tile flat and inactive. */
  disabled?: boolean;
  /** Overrides the OS Reduce Motion setting (tests, previews). */
  reducedMotion?: boolean;
  /** Called on every animated frame and whenever active changes. Cheap work only (it runs per frame). */
  onTilt?: (state: TiltState) => void;
  className?: string;
  style?: CSSProperties;
  /** Accessible name; leave out when the tile is decorative (it is then hidden from assistive tech). */
  label?: string;
}

export function TiltCard({
  children, max = 12, lift = 6, focusTilt = [-4, 6], focusRoot, disabled = false, reducedMotion, onTilt, className, style, label,
}: TiltCardProps) {
  const osReduced = useReducedMotion();
  const still = reducedMotion ?? osReduced;
  const host = useRef<HTMLDivElement>(null);
  const cb = useRef(onTilt);
  cb.current = onTilt;
  const cfg = useRef({ max, lift, focusTilt, still, disabled });
  cfg.current = { max, lift, focusTilt, still, disabled };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // [rx, ry, x, y, on]
    let springs: Spring[] = [0, 0, 0.5, 0.5, 0].map((v) => ({ v, vel: 0 }));
    let targets = [0, 0, 0.5, 0.5, 0];
    let active = false, source: TiltSource = 'none', focused = false, raf = 0, last = 0;

    const write = () => {
      const [rx, ry, x, y, on] = springs.map((s) => s.v) as [number, number, number, number, number];
      const c = cfg.current;
      el.style.setProperty('--tilt-rx', `${c.still ? 0 : rx.toFixed(2)}deg`);
      el.style.setProperty('--tilt-ry', `${c.still ? 0 : ry.toFixed(2)}deg`);
      el.style.setProperty('--tilt-x', x.toFixed(4));
      el.style.setProperty('--tilt-y', y.toFixed(4));
      el.style.setProperty('--tilt-on', on.toFixed(4));
      el.style.setProperty('--tilt-lift', `${c.still ? 0 : (on * c.lift).toFixed(2)}px`);
      cb.current?.({ x, y, rx: c.still ? 0 : rx, ry: c.still ? 0 : ry, on, active, source, still: c.still });
    };
    const frame = (t: number) => {
      const dt = last ? (t - last) / 1000 : 1 / 60;
      last = t;
      springs = springs.map((s, i) => springStep(s, targets[i]!, dt));
      write();
      if (springsSettled(springs, targets)) {
        springs = targets.map((v) => ({ v, vel: 0 }));
        write();
        raf = 0; last = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const set = (next: number[], isActive: boolean, src: TiltSource) => {
      const changed = isActive !== active;
      targets = next; active = isActive; source = src;
      el.dataset.tiltActive = isActive ? 'true' : 'false';
      if (cfg.current.still) {
        // No motion: jump straight there and report once.
        springs = targets.map((v) => ({ v, vel: 0 }));
        write();
        return;
      }
      if (changed) write();
      kick();
    };
    const rest = () => (focused && !cfg.current.disabled
      ? set([cfg.current.focusTilt[0], cfg.current.focusTilt[1], 0.5, 0.5, 0.6], true, 'focus')
      : set([0, 0, 0.5, 0.5, 0], false, 'none'));
    const aim = (e: PointerEvent) => {
      if (cfg.current.disabled) return;
      const t = tiltFromPoint(el.getBoundingClientRect(), e.clientX, e.clientY, cfg.current.max);
      set([t.rx, t.ry, t.x, t.y, 1], true, e.pointerType === 'touch' ? 'touch' : 'pointer');
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType !== 'touch' || e.buttons || e.pressure > 0) aim(e); };
    const onLeave = () => rest();
    const onUp = (e: PointerEvent) => { if (e.pointerType === 'touch') rest(); };
    const root = focusRoot?.current ?? el;
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as Element | null;
      focused = !!t && typeof t.matches === 'function' && safeMatches(t, ':focus-visible');
      if (focused && !active) rest();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (root.contains(e.relatedTarget as Node | null)) return;
      focused = false;
      if (source === 'focus') rest();
    };
    el.addEventListener('pointerenter', aim);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', aim);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onLeave);
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', onFocusOut);
    write();
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerenter', aim);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', aim);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onLeave);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
    };
  }, [focusRoot]);

  return (
    <div
      ref={host}
      className={['tilt', still ? 'is-still' : '', disabled ? 'is-disabled' : '', className].filter(Boolean).join(' ')}
      style={style}
      data-tilt-active="false"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <div className="tilt-card">{children}</div>
    </div>
  );
}

function safeMatches(el: Element, sel: string) {
  try { return el.matches(sel); } catch { return true; }
}
