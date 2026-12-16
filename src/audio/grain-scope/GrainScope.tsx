// maia-ui GrainScope: a granular synth's scope, not in merope (style of merope @ snapshot/flow-engine (df1621e));
// ported 15 Dec 2026 from ozo modules/synths/granular/GranularPanel.tsx @ ozo 02061b9. The grain source's peaks sit
// faint behind a play head, and the live grains float over them: across by where they read, up by pitch.
// It draws one still frame when idle and animates only while `live`: about 15 times a second with a short fade of the
// last frame, or twice a second with no trails when Reduce Motion is on. Nothing draws in a hidden tab.
// No engine import: the host passes the source peaks, the play position and a `grains()` poll.
import { useEffect, useRef } from 'react';
import { ScopeFrame } from '../scope-frame/ScopeFrame';
import { useReducedMotion } from '../../components/Effects';

/** One live grain, as a granular engine reports it. */
export interface Grain {
  /** Where in the source it reads, 0..1. */
  at: number;
  /** Its pitch in semitones from the root; drawn within ±24. */
  pitch: number;
  /** Its pan, -1..1 (not drawn; kept so a host can pass its grains as they are). */
  pan?: number;
  /** Its window level right now, 0..1: the dot's size and brightness. */
  level: number;
}

export interface GrainScopeProps {
  /** What the scope shows, read aloud and in the corner (the source name, "frozen"...). */
  label: string;
  /** The source's peaks, 0..1 each (one per column, any count). Leave out for a live input with no stored waveform. */
  peaks?: ArrayLike<number>;
  /** The play position, 0..1 of the source. */
  position: number;
  /** Draw the play head from the right edge (a live or fed source, where 0 is "now"). */
  headFromEnd?: boolean;
  /** Spray, 0..1 of the source: a faint band either side of the play head. Leave out to hide it. */
  spray?: number;
  /** The grains sounding now. Polled on each frame while `live`. */
  grains?: () => readonly Grain[];
  /** Animate. Off, the scope draws one still frame and stops. */
  live?: boolean;
  /** Called with true when the scope starts animating and false when it stops, so a host can switch its grain
   *  reports on only while someone is looking. */
  onActive?: (on: boolean) => void;
  height?: number;
  className?: string;
}

/** Turns a flat [at, pitch, pan, level, at, pitch, ...] list (what a worklet posts) into grains. Pure. */
export function grainsFromFlat(pts: ArrayLike<number>): Grain[] {
  const out: Grain[] = [];
  for (let i = 0; i + 3 < pts.length; i += 4) out.push({ at: pts[i]!, pitch: pts[i + 1]!, pan: pts[i + 2]!, level: pts[i + 3]! });
  return out;
}

/** Where the play head sits across, 0..1. Pure. */
export const headAt = (position: number, fromEnd = false): number => {
  const p = Math.max(0, Math.min(1, position));
  return fromEnd ? 1 - p : p;
};

/** Where and how a grain is drawn in a w x h canvas: centre, radius and opacity. Pure. */
export function grainDot(g: Grain, w: number, h: number, dpr = 1): { x: number; y: number; r: number; alpha: number } {
  const lv = Math.max(0, Math.min(1, g.level));
  const pitch = Math.max(-24, Math.min(24, g.pitch));
  return { x: g.at * w, y: h / 2 - (pitch / 24) * h * 0.42, r: (1.5 + 3.5 * lv) * dpr, alpha: 0.25 + 0.75 * lv };
}

/** Milliseconds between frames: twice a second with Reduce Motion, about 15 a second otherwise. Pure. */
export const grainFrameMs = (reduced: boolean): number => (reduced ? 500 : 66);

interface Frame { peaks?: ArrayLike<number>; position: number; headFromEnd: boolean; spray?: number; grains?: () => readonly Grain[] }

/** Paints one frame into the canvas. With `trails`, the last frame fades a little instead of being cleared. */
function paint(c: HTMLCanvasElement, v: Frame, trails: boolean) {
  const g = c.getContext('2d');
  if (!g) return;
  const dpr = devicePixelRatio || 1, w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const css = getComputedStyle(c);
  const source = css.getPropertyValue('--gs-source').trim(), head = css.getPropertyValue('--gs-head').trim(), dot = css.getPropertyValue('--gs-grain').trim();
  g.globalCompositeOperation = 'source-over';
  if (trails) {
    // A mask's colour only counts for its alpha.
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.45; g.fillStyle = 'black'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  } else g.clearRect(0, 0, w, h);
  // The source, faint and mirrored about the middle.
  if (v.peaks && v.peaks.length) {
    g.fillStyle = source; g.globalAlpha = 0.22;
    const bw = w / v.peaks.length;
    for (let i = 0; i < v.peaks.length; i++) { const p = v.peaks[i]! * h * 0.45; g.fillRect(i * bw, h / 2 - p, Math.max(1, bw), p * 2); }
  }
  const hx = headAt(v.position, v.headFromEnd) * w;
  // Spray: a faint band either side of the head.
  if (v.spray && v.spray > 0) { g.globalAlpha = 0.08; g.fillStyle = head; const s = v.spray * w; g.fillRect(hx - s, 0, s * 2, h); }
  // The play head.
  g.globalAlpha = 0.6; g.fillStyle = head;
  g.fillRect(hx - dpr, 0, 2 * dpr, h);
  // The grains.
  g.fillStyle = dot;
  for (const grain of v.grains?.() ?? []) {
    const d = grainDot(grain, w, h, dpr);
    g.globalAlpha = d.alpha;
    g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

/** A grain source's peaks and its live grains in maia-ui's ScopeFrame. */
export function GrainScope({ label, peaks, position, headFromEnd = false, spray, grains, live = false, onActive, height = 140, className }: GrainScopeProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  // The latest props, read by the frame loop without restarting it.
  const frame = useRef<Frame>({ peaks, position, headFromEnd, spray, grains });
  frame.current = { peaks, position, headFromEnd, spray, grains };
  const active = useRef(onActive);
  active.current = onActive;

  // Live: a frame loop at the comfort rate, skipped in a hidden tab.
  useEffect(() => {
    if (!live) return;
    active.current?.(true);
    let raf = 0, last = 0;
    const every = grainFrameMs(reduced);
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < every || document.hidden) return;
      last = t;
      if (ref.current) paint(ref.current, frame.current, !reduced);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); active.current?.(false); };
  }, [live, reduced]);

  // Idle: one still frame, redrawn only when what it shows changes (no grains: nothing is sounding).
  useEffect(() => {
    if (!live && ref.current) paint(ref.current, { peaks, position, headFromEnd, spray }, false);
  }, [live, peaks, position, headFromEnd, spray]);

  return (
    <div className={`grain-scope${className ? ` ${className}` : ''}`} role="img" aria-label={label}>
      <ScopeFrame canvasRef={ref} height={height} label={label} />
    </div>
  );
}
