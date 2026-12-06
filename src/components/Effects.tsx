// maia-ui effect layers, new in maia-ui (no Merope source; the look follows merope's quiet glow and motion,
// src/styles/player.css @ snapshot/flow-engine (df1621e)). Optional light behind or on a control: an XY field, a
// progress head, a spinner, a slider or knob fill. maia-ui ships no engine of its own beyond a small 2D one; an app
// registers a richer one (a Holo or Iris adapter) through EffectsProvider. With none, controls keep their CSS look.

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import { Segmented } from './Controls';
import { comfortMotionReduced, comfortState, subscribeComfort } from '../theme/comfort';

/** Performance mode and Calm visuals turn decorative effect layers off too. */
const comfortQuietDecor = () => { const s = comfortState(); return s.performance || s.calm; };

/* The preference ---------------------------------------------------------- */

export type EffectsLevel = 'off' | 'subtle' | 'full';

const KEY = 'maia-ui.effects';
const subs = new Set<() => void>();
let stored: EffectsLevel | null = null;

const readStored = (): EffectsLevel => {
  if (stored) return stored;
  try {
    const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    stored = v === 'off' || v === 'subtle' || v === 'full' ? v : 'subtle';
  } catch {
    stored = 'subtle';
  }
  return stored;
};

/** Sets the app-wide effects preference (saved in localStorage). */
export function setEffectsLevel(level: EffectsLevel) {
  stored = level;
  try {
    localStorage.setItem(KEY, level);
  } catch {
    /* storage off: still applies for this page */
  }
  subs.forEach((f) => f());
}

/** True when motion should stop: the comfort setting on <html> (data-motion="reduce"), which follows the OS's Reduce
 *  Motion unless the person overrode it in ComfortMenu (theme/comfort.ts). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeComfort, comfortMotionReduced, () => false);
}

/** The saved preference, as chosen (Reduce Motion is applied by useEffectsLevel). */
export function useEffectsPreference(): EffectsLevel {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          stored = null;
          f();
        }
      };
      addEventListener('storage', onStorage);
      return () => {
        subs.delete(f);
        removeEventListener('storage', onStorage);
      };
    },
    readStored,
    () => 'subtle',
  );
}

/** The level controls should draw at: the preference, forced off by Reduce Motion. */
export function useEffectsLevel(): EffectsLevel {
  const pref = useEffectsPreference();
  const pinned = useContext(LevelContext);
  const reduced = useReducedMotion();
  const quiet = useSyncExternalStore(subscribeComfort, comfortQuietDecor, () => false);
  return reduced || quiet ? 'off' : (pinned ?? pref);
}

/** Off / Subtle / Full, for a settings page or a header. Says when Reduce Motion holds it off. */
export function EffectsToggle({ label = 'Effects' }: { label?: string }) {
  const pref = useEffectsPreference();
  const reduced = useReducedMotion();
  return (
    <span className="effects-toggle">
      <Segmented label={label} value={pref} onChange={setEffectsLevel}
        options={[{ value: 'off', label: 'Off' }, { value: 'subtle', label: 'Subtle' }, { value: 'full', label: 'Full' }]} />
      {reduced ? <span className="effects-note">Reduce Motion is on, so effects stay off</span> : null}
    </span>
  );
}

/* The engine interface ---------------------------------------------------- */

/** Which kind of control a layer decorates. */
export type EffectKind = 'field' | 'progress' | 'spinner' | 'fill';

/** What a control tells its layer each time it changes. All values 0..1. */
export interface EffectState {
  value?: number;
  x?: number;
  y?: number;
  /** Being dragged or otherwise worked right now. */
  active?: boolean;
  /** Indeterminate progress or a spinner. */
  busy?: boolean;
}

export interface EffectLayerSpec {
  kind: EffectKind;
  level: Exclude<EffectsLevel, 'off'>;
  /** A CSS colour for the layer (the control's tone). */
  color: string;
}

export interface EffectHandle {
  update(state: EffectState): void;
  /** Stop drawing and free what the layer holds. */
  detach(): void;
}

/** What an app registers. `attach` receives the host element (position: relative) and should draw inside it, sharing
 *  one rendering context across every layer it serves. It is called only while the control is on screen. */
export interface EffectsEngine {
  name: string;
  attach(host: HTMLElement, spec: EffectLayerSpec): EffectHandle;
}

const EngineContext = createContext<EffectsEngine | null>(null);
const LevelContext = createContext<EffectsLevel | null>(null);

/** Gives every control below it an effects engine. Without one, controls keep their CSS look. `level` pins the level
 *  for this subtree (a preview, a demo); otherwise the saved preference applies. Reduce Motion always wins. */
export function EffectsProvider({ engine, level, children }: { engine: EffectsEngine | null; level?: EffectsLevel; children: ReactNode }) {
  const parent = useContext(EngineContext);
  const inner = <EngineContext.Provider value={engine ?? parent}>{children}</EngineContext.Provider>;
  return level ? <LevelContext.Provider value={level}>{inner}</LevelContext.Provider> : inner;
}

export function useEffectsEngine(): EffectsEngine | null {
  return useContext(EngineContext);
}

/** Wires one control to the engine: attaches while visible and allowed, detaches when it scrolls away, the level drops
 *  to off, or the control unmounts. `enabled={false}` (a control's `effects` prop) opts out. */
export function useEffectLayer(host: RefObject<HTMLElement | null>, kind: EffectKind, state: EffectState, enabled = true, color = 'var(--ink-solid)') {
  const engine = useEffectsEngine();
  const level = useEffectsLevel();
  const handle = useRef<EffectHandle | null>(null);
  const last = useRef(state);
  last.current = state;
  const on = Boolean(engine && enabled && level !== 'off');
  useEffect(() => {
    const el = host.current;
    if (!on || !el || !engine) return;
    const attach = () => {
      if (handle.current) return;
      const resolved = color.startsWith('var(') ? getComputedStyle(el).getPropertyValue(color.slice(4, -1)).trim() || '#f4f4f0' : color;
      handle.current = engine.attach(el, { kind, level: level as 'subtle' | 'full', color: resolved });
      handle.current.update(last.current);
    };
    const detach = () => {
      handle.current?.detach();
      handle.current = null;
    };
    if (typeof IntersectionObserver === 'undefined') {
      attach();
      return detach;
    }
    // Attach now if it is on screen, then follow scrolling: an observer, plus a cheap rect check on scroll because
    // observers can go quiet in a background tab.
    const check = () => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) attach();
      else detach();
    };
    check();
    const io = new IntersectionObserver((entries) => (entries.some((e) => e.isIntersecting) ? attach() : detach()));
    io.observe(el);
    addEventListener('scroll', check, { passive: true, capture: true });
    return () => {
      io.disconnect();
      removeEventListener('scroll', check, { capture: true });
      detach();
    };
  }, [on, engine, kind, level, color]);
  useEffect(() => {
    handle.current?.update(state);
  }, [state.value, state.x, state.y, state.active, state.busy]);
  return on;
}

/* A small built-in engine ------------------------------------------------- */

/** The spinner canvas reaches this far past its host on every side (effects.css). */
const SPINNER_PAD = 8;

interface Mote { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number }
interface Layer {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  spec: EffectLayerSpec;
  state: EffectState;
  motes: Mote[];
  trail: { x: number; y: number; t: number }[];
  t: number;
  idle: number;
}

/** maia-ui's own light engine: 2D motes, glows and trails, one requestAnimationFrame loop for every layer, drawing only
 *  while a layer is on screen and has something to show. Each attach makes a fresh canvas (none is reused after a
 *  detach). Apps with a GPU engine (Holo, Iris) register their own EffectsEngine instead. */
export function createMoteEngine(): EffectsEngine {
  const layers = new Set<Layer>();
  let raf = 0;
  let prev = 0;
  const wake = () => {
    if (!raf && layers.size) {
      prev = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  // Quiet on purpose: subtle is something you notice after a second or two, full is a little more. Every glow is the
  // control's own colour, small, and low alpha; motes are few, tiny and slow.
  const LOOK = {
    subtle: { glow: 0.07, radius: 6, ring: 10, trail: 0.1, trailTime: 0.35, motes: 1.6, moteA: 0.32, moteR: 0.7 },
    full: { glow: 0.13, radius: 9, ring: 16, trail: 0.18, trailTime: 0.6, motes: 3.5, moteA: 0.45, moteR: 0.95 },
  } as const;
  const spawn = (L: Layer, x: number, y: number, spread: number, up: number) => {
    const k = LOOK[L.spec.level];
    if (L.motes.length > 8) return;
    L.motes.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: (Math.random() - 0.5) * 4,
      vy: -up * (0.3 + Math.random() * 0.4),
      life: 0,
      max: 1.2 + Math.random() * 0.9,
      r: k.moteR * (0.7 + Math.random() * 0.5),
    });
  };
  const draw = (L: Layer, dt: number) => {
    const { canvas, ctx, spec, state } = L;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    L.t += dt;
    const k = LOOK[spec.level];
    const rate = k.motes * dt;
    const dot = (x: number, y: number, radius: number, alpha: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, withAlpha(spec.color, alpha));
      g.addColorStop(1, withAlpha(spec.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    let busy = false;
    if (spec.kind === 'field') {
      const px = (state.x ?? 0.5) * w;
      const py = (1 - (state.y ?? 0.5)) * h;
      L.trail.push({ x: px, y: py, t: L.t });
      L.trail = L.trail.filter((p) => L.t - p.t < k.trailTime);
      // a small soft ring near the thumb, a short fading trail while it moves
      ctx.strokeStyle = withAlpha(spec.color, k.glow * 1.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, k.ring, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 1; i < L.trail.length; i++) {
        const a = L.trail[i - 1];
        const b = L.trail[i];
        const f = 1 - (L.t - b.t) / k.trailTime;
        ctx.strokeStyle = withAlpha(spec.color, k.trail * f);
        ctx.lineWidth = 1 + f;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (state.active && Math.random() < rate) spawn(L, px, py, 4, 5);
      busy = Boolean(state.active) || L.trail.length > 1;
    } else if (spec.kind === 'progress' || spec.kind === 'fill') {
      const v = state.busy ? ((L.t * 0.7) % 1.3) - 0.15 : (state.value ?? 0);
      if (v > 0 && v < 1.02) {
        const hx = Math.max(0, Math.min(1, v)) * w;
        const hy = h / 2;
        dot(hx, hy, k.radius, state.busy ? k.glow * 0.7 : k.glow);
        const shed = spec.kind === 'progress' ? rate : state.active ? rate : 0;
        if (Math.random() < shed) spawn(L, hx, hy, 2, state.busy ? 1 : 5);
      }
      busy = (spec.kind === 'progress' && Boolean(state.busy)) || Boolean(state.active) || L.motes.length > 0;
    } else if (spec.kind === 'spinner') {
      const cx = w / 2;
      const cy = h / 2;
      const r = (Math.min(w, h) / 2 - SPINNER_PAD) * 0.82;
      const a = state.busy ? L.t * 5.7 : (state.value ?? 0) * Math.PI * 2;
      const hx = cx + r * Math.sin(a);
      const hy = cy - r * Math.cos(a);
      dot(hx, hy, k.radius * 0.8, k.glow * 1.2);
      if ((state.busy || state.active) && Math.random() < rate * 0.5) spawn(L, hx, hy, 1, 3);
      busy = Boolean(state.busy || state.active);
    }
    for (const m of L.motes) {
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const f = Math.sin(Math.PI * Math.min(1, m.life / m.max));
      ctx.fillStyle = withAlpha(spec.color, Math.max(0, f) * k.moteA);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    L.motes = L.motes.filter((m) => m.life < m.max);
    return busy || L.motes.length > 0;
  };
  function tick(now: number) {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    let any = false;
    for (const L of layers) {
      const live = draw(L, dt);
      L.idle = live ? 0 : L.idle + dt;
      if (live || L.idle < 0.2) any = true;
    }
    raf = any ? requestAnimationFrame(tick) : 0;
  }
  return {
    name: 'motes',
    attach(host, spec) {
      const canvas = document.createElement('canvas');
      canvas.className = 'effect-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.dataset.kind = spec.kind;
      host.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        canvas.remove();
        return { update() {}, detach() {} };
      }
      const L: Layer = { host, canvas, ctx, spec, state: {}, motes: [], trail: [], t: 0, idle: 0 };
      layers.add(L);
      wake();
      return {
        update(state) {
          L.state = state;
          L.idle = 0;
          wake();
        },
        detach() {
          layers.delete(L);
          canvas.remove();
        },
      };
    },
  };
}

/** Any CSS colour (hex, rgb, a named colour) with a new alpha, for canvas fills. */
function withAlpha(color: string, a: number): string {
  const c = color.trim();
  if (c.startsWith('#')) {
    const h = c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1, 7);
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(/[ ,/]+/).filter(Boolean);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return c;
}

/** Exported for engines and tests: any hex or rgb() colour with a new alpha. */
export const colorWithAlpha = withAlpha;
