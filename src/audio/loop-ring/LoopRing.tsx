// LoopRing: one loop track you can see, as a ring (or a strip) with a playhead. New in maia-ui (not in merope), in the
// style of merope's scope @ snapshot/flow-engine (df1621e), beside ClipView and BufferWave, on the shared frame loop.
//
// The loop's waveform runs once round the ring, clockwise from the top (start) back to the top (end): each column is a
// short radial bar, outward for the high peak and inward for the low. The playhead is a dot on the ring with a fading
// tail behind it. Recording draws a growing arc in the record colour (and the length so far, when it is known);
// overdub tints the arc ahead of the playhead; stopped and muted dim the wave. `variant="strip"` draws the same thing
// as a flat strip (a narrow panel, a phone).
//
// Calm: 30 fps while it plays or records; 4 under Reduce Motion or Calm visuals (no tail); 2 in Performance mode (no
// glow, no tail, a plain tick for the playhead); nothing while stopped, empty, hidden or offscreen (one still frame).
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { addFrameClient, frameEnv, kickFrames, type FrameClient } from '../../components/frameLoop';

/* ---------- maths (pure, tested) ---------- */

export type LoopRingState = 'empty' | 'armed' | 'recording' | 'overdub' | 'playing' | 'stopped' | 'muted';

/** Peaks over the whole loop, start to end: lo and hi per column (-1..1), `count` columns filled. */
export interface LoopPeaks { lo: ArrayLike<number>; hi: ArrayLike<number>; count: number }

const MOVING: ReadonlySet<LoopRingState> = new Set(['recording', 'overdub', 'playing', 'muted', 'armed']);

/** How fast the ring redraws for the page's settings (0: draw once and rest). */
export function ringFps(e: { state: LoopRingState; visible: boolean; hidden: boolean; reduceMotion: boolean; calm: boolean; performance: boolean }): number {
  if (!MOVING.has(e.state) || !e.visible || e.hidden) return 0;
  if (e.performance) return 2;
  if (e.reduceMotion || e.calm) return 4;
  return 30;
}

/** Fold `count` loop columns into `n` segments (max of hi, min of lo); empty segments are 0. */
export function ringSegments(p: LoopPeaks | null, n: number): { lo: Float32Array; hi: Float32Array } {
  const lo = new Float32Array(Math.max(0, n)), hi = new Float32Array(Math.max(0, n));
  const c = p ? Math.min(p.count, p.lo.length, p.hi.length) : 0;
  if (!p || c <= 0 || n <= 0) return { lo, hi };
  for (let s = 0; s < n; s++) {
    const a = Math.floor((s * c) / n), b = Math.max(a + 1, Math.floor(((s + 1) * c) / n));
    let l = 0, h = 0;
    for (let i = a; i < b && i < c; i++) { const pl = p.lo[i]!, ph = p.hi[i]!; if (pl < l) l = pl; if (ph > h) h = ph; }
    lo[s] = Math.max(-1, l); hi[s] = Math.min(1, h);
  }
  return { lo, hi };
}

/** The angle of a loop position (0..1): 0 at the top, clockwise. Reverse runs the same ring the other way. */
export function ringAngle(pos: number, reverse = false): number {
  const p = ((pos % 1) + 1) % 1;
  return -Math.PI / 2 + (reverse ? 1 - p : p) * Math.PI * 2;
}

/** What a screen reader hears for the state. */
export function ringWords(state: LoopRingState): string {
  return { empty: 'empty', armed: 'waiting to record', recording: 'recording', overdub: 'overdubbing', playing: 'playing', stopped: 'stopped', muted: 'muted' }[state];
}

/* ---------- drawing ---------- */

export interface LoopRingProps {
  /** Peaks over the loop (start to end); read when it draws. Null or empty draws the bare ring. */
  peaks: () => LoopPeaks | null;
  /** The playhead, 0..1 through the loop (read per frame); null hides it. */
  position?: () => number | null;
  /** While recording: how far through the length it will have (0..1), or null for a free length. */
  progress?: () => number | null;
  state: LoopRingState;
  /** Accessible name ("Track 1"). */
  label: string;
  /** Extra words for screen readers (the length, the bars). */
  detail?: string;
  variant?: 'ring' | 'strip';
  /** Ring: the diameter in px. Strip: the height. */
  size?: number;
  /** The wave colour (any CSS colour or var(--x)); default --lr-wave, else --live. */
  colour?: string;
  reverse?: boolean;
  /** Bump to redraw a still ring (new content, a cleared loop). */
  version?: number;
  className?: string;
  style?: CSSProperties;
  /** Makes the ring a button (select a track, press record): the ring and its caption in one toggle button. */
  onPress?: () => void;
  /** With onPress: shown as pressed (the selected track). */
  pressed?: boolean;
  /** A line under the ring (the track number and its state). */
  caption?: ReactNode;
  /** Hover text for the button. */
  title?: string;
}

interface Opts { peaks: () => LoopPeaks | null; position?: () => number | null; progress?: () => number | null; state: LoopRingState; variant: 'ring' | 'strip'; reverse: boolean }

class RingRenderer implements FrameClient {
  visible = true;
  nextAt = 0;
  constructor(private canvas: HTMLCanvasElement, public o: Opts) {}
  wake() { this.nextAt = 0; kickFrames(); }
  setVisible(v: boolean) { this.visible = v; this.wake(); }
  step(now: number): boolean {
    const fps = ringFps({ state: this.o.state, visible: this.visible, hidden: typeof document !== 'undefined' && document.hidden, reduceMotion: frameEnv.reduceMotion, calm: frameEnv.calm, performance: frameEnv.performance });
    if (!fps) { this.draw(); return false; }
    if (now >= this.nextAt) { this.nextAt = now + 1000 / fps; this.draw(); }
    return true;
  }
  draw() {
    const c = this.canvas, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'); if (!g) return;
    g.clearRect(0, 0, w, h);
    const css = getComputedStyle(c);
    const v = (n: string, d: string) => css.getPropertyValue(n).trim() || d;
    const wave = v('--lr-wave', v('--live', '#8affc1'));
    const rec = v('--lr-rec', v('--error', '#ff6b7a'));
    const dub = v('--lr-dub', v('--warn', '#ffc66b'));
    const faint = v('--hairline-soft', 'rgba(255,255,255,.08)');
    const { state, variant, reverse } = this.o;
    const calm = frameEnv.reduceMotion || frameEnv.calm || frameEnv.performance;
    const dim = state === 'stopped' || state === 'muted' || state === 'empty';
    const pos = this.o.position?.() ?? null;
    const prog = state === 'recording' ? this.o.progress?.() ?? null : null;
    const p = this.o.peaks();
    if (variant === 'strip') {
      const n = Math.max(8, Math.floor(w / (2 * dpr)));
      const seg = ringSegments(p, n), mid = h / 2;
      g.fillStyle = faint; g.fillRect(0, Math.floor(mid), w, Math.max(1, dpr));
      g.globalAlpha = dim ? 0.4 : 1; g.fillStyle = wave;
      if (!frameEnv.performance && !dim) { g.shadowColor = wave; g.shadowBlur = 3 * dpr; }
      for (let i = 0; i < n; i++) {
        const k = reverse ? n - 1 - i : i;
        const y0 = mid - seg.hi[k]! * mid * 0.92, y1 = mid - seg.lo[k]! * mid * 0.92;
        g.fillRect((i * w) / n, y0, Math.max(1, w / n - dpr), Math.max(dpr, y1 - y0));
      }
      g.shadowBlur = 0; g.globalAlpha = 1;
      if (prog !== null) { g.fillStyle = rec; g.globalAlpha = 0.25; g.fillRect(0, 0, w * Math.min(1, prog), h); g.globalAlpha = 1; }
      if (pos !== null && state !== 'empty') {
        const x = Math.round(((reverse ? 1 - pos : pos) % 1) * w);
        g.fillStyle = state === 'recording' ? rec : state === 'overdub' ? dub : wave;
        g.fillRect(x - dpr, 0, Math.max(1, 2 * dpr), h);
      }
      return;
    }
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 3 * dpr;
    if (R <= 2 * dpr) return; // too small to draw (folded or not laid out yet): a negative radius throws
    const r0 = R * 0.72, amp = R * 0.24;
    // the ring itself
    g.strokeStyle = faint; g.lineWidth = Math.max(1, dpr);
    g.beginPath(); g.arc(cx, cy, r0, 0, Math.PI * 2); g.stroke();
    // the wave, round the ring
    const n = Math.max(24, Math.min(240, Math.round(R * 1.6 / dpr)));
    const seg = ringSegments(p, n);
    g.strokeStyle = wave; g.globalAlpha = dim ? 0.38 : 0.95; g.lineWidth = Math.max(1, ((Math.PI * 2 * r0) / n) * 0.55);
    if (!frameEnv.performance && !dim) { g.shadowColor = wave; g.shadowBlur = 4 * dpr; }
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const hi = seg.hi[i]!, lo = seg.lo[i]!;
      if (hi - lo < 0.004) continue;
      const a = ringAngle((i + 0.5) / n, reverse), ca = Math.cos(a), sa = Math.sin(a);
      g.moveTo(cx + ca * (r0 - Math.max(0, -lo) * amp), cy + sa * (r0 - Math.max(0, -lo) * amp));
      g.lineTo(cx + ca * (r0 + Math.max(0, hi) * amp), cy + sa * (r0 + Math.max(0, hi) * amp));
    }
    g.stroke(); g.shadowBlur = 0; g.globalAlpha = 1;
    // recording: the arc so far; overdub: a tinted ring
    if (prog !== null) {
      g.strokeStyle = rec; g.lineWidth = 2.5 * dpr; g.globalAlpha = 0.9;
      g.beginPath(); g.arc(cx, cy, R - dpr, ringAngle(0), ringAngle(0) + Math.PI * 2 * Math.min(1, prog)); g.stroke(); g.globalAlpha = 1;
    } else if (state === 'recording' || state === 'armed') {
      g.strokeStyle = rec; g.lineWidth = 1.5 * dpr; g.globalAlpha = state === 'armed' ? 0.45 : 0.8;
      g.setLineDash(state === 'armed' ? [3 * dpr, 4 * dpr] : []);
      g.beginPath(); g.arc(cx, cy, R - dpr, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    if (state === 'overdub') { g.strokeStyle = dub; g.globalAlpha = 0.55; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(cx, cy, R - dpr, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
    // the playhead: a dot, with a fading tail behind it (not when calm)
    if (pos !== null && state !== 'empty') {
      const a = ringAngle(pos, reverse);
      const head = state === 'recording' ? rec : state === 'overdub' ? dub : wave;
      if (!calm && !dim) {
        const tail = Math.PI * 0.45, dir = reverse ? 1 : -1, steps = 18;
        for (let i = 0; i < steps; i++) {
          g.globalAlpha = 0.35 * (1 - i / steps); g.strokeStyle = head; g.lineWidth = 2 * dpr;
          g.beginPath();
          const a0 = a + dir * (tail * i) / steps, a1 = a + dir * (tail * (i + 1)) / steps;
          g.arc(cx, cy, r0, Math.min(a0, a1), Math.max(a0, a1)); g.stroke();
        }
        g.globalAlpha = 1;
      }
      const x = cx + Math.cos(a) * r0, y = cy + Math.sin(a) * r0;
      g.fillStyle = head;
      if (frameEnv.performance) { g.fillRect(x - dpr, y - 4 * dpr, 2 * dpr, 8 * dpr); }
      else { if (!dim) { g.shadowColor = head; g.shadowBlur = 6 * dpr; } g.beginPath(); g.arc(x, y, 3.2 * dpr, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; }
    }
    // the loop's start: a small tick at the top
    g.fillStyle = faint; g.fillRect(cx - dpr / 2, cy - R, Math.max(1, dpr), 5 * dpr);
  }
}

/** One loop as a ring (or a strip) with a playhead. Colours: `colour`, or --lr-wave; --lr-rec and --lr-dub. */
export function LoopRing({ peaks, position, progress, state, label, detail, variant = 'ring', size = 96, colour, reverse = false, version = 0, className, style, onPress, pressed, caption, title }: LoopRingProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const r = useRef<RingRenderer | null>(null);
  const live = useRef({ peaks, position, progress }); live.current = { peaks, position, progress };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const rr = new RingRenderer(c, { peaks: () => live.current.peaks(), position: () => live.current.position?.() ?? null, progress: () => live.current.progress?.() ?? null, state, variant, reverse });
    r.current = rr;
    const off = addFrameClient(c, rr);
    rr.wake();
    return () => { off(); r.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const rr = r.current; if (rr) { rr.o.state = state; rr.o.variant = variant; rr.o.reverse = reverse; rr.wake(); } }, [state, variant, reverse, version]);
  const dims: CSSProperties = variant === 'ring' ? { width: size, height: size } : { height: size };
  const st = { ...dims, ...(colour ? { ['--lr-wave' as string]: colour } : {}), ...style } as CSSProperties;
  const name = `${label}: ${ringWords(state)}${detail ? `, ${detail}` : ''}`;
  const ring = (
    <div className={onPress ? 'loop-ring' : ['loop-ring', className].filter(Boolean).join(' ')} data-variant={variant} data-state={state} style={st}>
      <canvas ref={canvas} role={onPress ? undefined : 'img'} aria-hidden={onPress ? true : undefined} aria-label={onPress ? undefined : name} />
    </div>
  );
  if (!onPress) return caption ? <span className={['loop-ring-wrap', className].filter(Boolean).join(' ')} data-variant={variant}>{ring}<span className="loop-ring-cap">{caption}</span></span> : ring;
  return (
    <button type="button" className={['loop-ring-btn', className].filter(Boolean).join(' ')} data-variant={variant} aria-pressed={pressed ?? undefined} aria-label={name} title={title} onClick={onPress}>
      {ring}{caption && <span className="loop-ring-cap" aria-hidden="true">{caption}</span>}
    </button>
  );
}
