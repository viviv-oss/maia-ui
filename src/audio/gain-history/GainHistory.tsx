// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). Added 17 Dec 2026 for Viviv
// Audio's Level compressor: a compressor's last few seconds, scrolling right to left. The input level as a dim filled
// area, the output as a line over it, the gain reduction hanging from the top in the accent, all on one dB scale, with
// the reduction now as a big readout and an optional threshold line the person drags (or moves with the arrow keys).
// It draws what it is given and does no DSP.
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { captureDrag } from '../../lib/dragLock';

/** One moment: the input and output levels (dBFS) and the gain reduction (dB, positive). */
export interface GainFrame {
  inDb: number;
  outDb: number;
  grDb: number;
}

/* ----------------------------------------------------------------------------------------------------------------
 * Pure helpers (tested)
 * -------------------------------------------------------------------------------------------------------------- */

/** Where a dBFS level sits: 0 dBFS at the top, `floor` at the bottom. Held at both. */
export function historyY(db: number, height: number, floor = -60): number {
  if (!Number.isFinite(db)) return height;
  const t = Math.min(1, Math.max(0, db / floor));
  return t * height;
}

/** The dBFS at a height (the reverse of historyY), rounded to tenths. */
export function historyDb(y: number, height: number, floor = -60): number {
  const t = Math.min(1, Math.max(0, y / Math.max(1, height)));
  return Math.round(t * floor * 10) / 10;
}

/** How far down the reduction reaches: `gr` dB on the same scale as the levels (0 at the top). */
export function grDepth(gr: number, height: number, floor = -60): number {
  if (!(gr > 0)) return 0;
  return Math.min(height, (gr / -floor) * height);
}

/** Whether a press at height y is close enough to the threshold line to grab it (10 px either side). */
export function thresholdHit(y: number, threshold: number, height: number, floor = -60, reach = 10): boolean {
  return Math.abs(y - historyY(threshold, height, floor)) <= reach;
}

/** "−4.2 dB" for a reduction, "0.0 dB" for none. */
export function grText(gr: number): string {
  const v = gr > 0.05 ? gr : 0;
  return `${v > 0 ? '−' : ''}${v.toFixed(1)} dB`;
}

/** A fixed-size ring of frames, oldest first when read. */
export class GainRing {
  private readonly buf: GainFrame[];
  private at = 0;
  private count = 0;
  constructor(readonly size: number) {
    this.buf = Array.from({ length: Math.max(1, size) }, () => ({ inDb: -Infinity, outDb: -Infinity, grDb: 0 }));
  }
  push(f: GainFrame): void {
    this.buf[this.at] = f;
    this.at = (this.at + 1) % this.buf.length;
    this.count = Math.min(this.count + 1, this.buf.length);
  }
  /** The frames held, oldest first. */
  frames(): GainFrame[] {
    const n = this.buf.length, out: GainFrame[] = [];
    for (let i = n - this.count; i < n; i++) out.push(this.buf[(this.at + i) % n]!);
    return out;
  }
  get length(): number { return this.count; }
}

/* ----------------------------------------------------------------------------------------------------------------
 * The view
 * -------------------------------------------------------------------------------------------------------------- */

export interface GainHistoryProps {
  /** Spoken name, e.g. "Gain reduction history". */
  label: string;
  /** The levels now, polled every frame (null: nothing new, the history still scrolls with silence). */
  sample: () => GainFrame | null;
  /** The threshold (dBFS), drawn as a line; with onThreshold the person drags it. */
  threshold?: number;
  onThreshold?: (db: number) => void;
  /** Seconds of history across the width. Default 4. */
  seconds?: number;
  /** The quietest dBFS shown (the bottom). Default -60. */
  floor?: number;
  width?: number;
  height?: number;
  /** The reduction's colour. Default the warm accent (--accent-warm, else --accent). */
  color?: string;
  /** Frames per second. Default 30 (Performance mode: 15). */
  fps?: number;
  /** Performance mode: no glow, 15 fps. Also read from <html data-performance="on">. */
  performance?: boolean;
  className?: string;
  style?: CSSProperties;
}

function readEnv() {
  const el = typeof document === 'undefined' ? null : document.documentElement;
  const motion = el?.getAttribute('data-motion');
  return {
    performance: el?.getAttribute('data-performance') === 'on',
    alwaysLive: el?.getAttribute('data-live') === 'always',
    reduceMotion: motion ? motion === 'reduce' : typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

function resolveColour(el: Element, c: string, fallback: string): string {
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(c.trim());
  if (!m) return c;
  return getComputedStyle(el).getPropertyValue(m[1]!).trim() || m[2]?.trim() || fallback;
}

export function GainHistory(props: GainHistoryProps) {
  const { label, className, style } = props;
  const width = Math.max(120, Math.round(props.width ?? 480));
  const height = Math.max(60, Math.round(props.height ?? 180));
  const floor = props.floor && props.floor < 0 ? props.floor : -60;
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const ref = useRef(props);
  ref.current = props;
  const columns = Math.max(30, Math.round((props.seconds ?? 4) * (props.fps ?? 30)));
  const ring = useRef(new GainRing(columns));
  if (ring.current.size !== columns) ring.current = new GainRing(columns);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    let env = readEnv(), raf = 0, timer: ReturnType<typeof setTimeout> | 0 = 0, last = 0, dead = false;
    const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    c.width = width * dpr; c.height = height * dpr;
    const draw = () => {
      const p = ref.current;
      const cs = getComputedStyle(c);
      const tok = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
      const grid = tok('--gain-history-grid', tok('--hairline-soft', 'rgba(255,255,255,0.08)'));
      const inFill = tok('--gain-history-in', 'rgba(255,255,255,0.10)');
      const outLine = tok('--gain-history-out', tok('--ink-dim', 'rgba(255,255,255,0.6)'));
      const thr = tok('--gain-history-threshold', tok('--ink', '#fff'));
      const accent = tok('--accent-warm', tok('--accent', '#ffb86b'));
      const hue = resolveColour(c, p.color ?? accent, accent);
      const perf = p.performance ?? env.performance;
      const glow = !perf && !env.reduceMotion;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, width, height);
      // Grid every 12 dB.
      g.lineWidth = 1; g.strokeStyle = grid; g.beginPath();
      for (let d = -12; d > floor; d -= 12) { const y = Math.round(historyY(d, height, floor)) + 0.5; g.moveTo(0, y); g.lineTo(width, y); }
      g.stroke();
      const frames = ring.current.frames(), n = frames.length, step = width / (columns - 1);
      const x0 = width - (n - 1) * step;
      if (n > 1) {
        // The input: a dim filled area from the bottom.
        g.fillStyle = inFill; g.beginPath(); g.moveTo(x0, height);
        frames.forEach((f, i) => g.lineTo(x0 + i * step, historyY(f.inDb, height, floor)));
        g.lineTo(width, height); g.closePath(); g.fill();
        // The output: a line.
        g.strokeStyle = outLine; g.lineWidth = 1.25; g.lineJoin = 'round'; g.beginPath();
        frames.forEach((f, i) => { const y = historyY(f.outDb, height, floor); if (i) g.lineTo(x0 + i * step, y); else g.moveTo(x0, y); });
        g.stroke();
        // The reduction, hanging from the top.
        g.fillStyle = hue; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(x0, 0);
        frames.forEach((f, i) => g.lineTo(x0 + i * step, grDepth(f.grDb, height, floor)));
        g.lineTo(width, 0); g.closePath(); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = hue; g.lineWidth = 1.75;
        if (glow) { g.shadowColor = hue; g.shadowBlur = 8; }
        g.beginPath();
        frames.forEach((f, i) => { const y = grDepth(f.grDb, height, floor); if (i) g.lineTo(x0 + i * step, y); else g.moveTo(x0, y); });
        g.stroke(); g.shadowBlur = 0;
      }
      // The threshold.
      if (p.threshold !== undefined && Number.isFinite(p.threshold)) {
        const y = Math.round(historyY(p.threshold, height, floor)) + 0.5;
        g.strokeStyle = thr; g.globalAlpha = 0.8; g.setLineDash([4, 4]); g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, y); g.lineTo(width, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
      const lastFrame = frames[n - 1];
      if (readout.current) readout.current.textContent = grText(lastFrame?.grDb ?? 0);
    };
    const loop = (now: number) => {
      raf = 0; if (timer) { clearTimeout(timer); timer = 0; }
      if (dead) return;
      const p = ref.current, perf = p.performance ?? env.performance;
      const fps = perf ? Math.min(15, p.fps ?? 30) : p.fps ?? 30;
      const shown = typeof document === 'undefined' || !document.hidden || env.alwaysLive;
      const every = 1000 / Math.max(1, p.fps ?? 30);
      if (shown && now - last >= 1000 / Math.max(1, fps) - 2) {
        // The history moves with the clock, not with the frames drawn: a throttled or stalled frame clock (Performance
        // mode, a plugin window WebKit thinks is hidden) still scrolls it at the right speed, the gap filled with the
        // newest reading.
        const due = last ? Math.min(columns, Math.max(1, Math.round((now - last) / every))) : 1;
        last = now;
        const f = p.sample() ?? { inDb: -Infinity, outDb: -Infinity, grDb: 0 };
        for (let i = 0; i < due; i++) ring.current.push(f);
        draw();
      }
      schedule();
    };
    const schedule = () => {
      if (raf || timer || dead) return;
      if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
      // A plugin window WebKit thinks is hidden stalls its frame clock: a timer keeps the history moving.
      if (env.alwaysLive || typeof requestAnimationFrame !== 'function') timer = setTimeout(() => { timer = 0; if (raf) { cancelAnimationFrame(raf); raf = 0; } loop(performance.now()); }, 40);
    };
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => { env = readEnv(); }) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-performance', 'data-motion', 'data-live'] });
    draw();
    schedule();
    return () => { dead = true; if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer); mo?.disconnect(); };
  }, [width, height, floor, columns]);

  const drag = props.onThreshold !== undefined && props.threshold !== undefined;
  const setFrom = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    ref.current.onThreshold?.(historyDb(e.clientY - r.top, r.height, floor));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = ref.current.threshold ?? 0, by = e.shiftKey ? 0.1 : 1;
    const next = e.key === 'ArrowUp' ? t + by : e.key === 'ArrowDown' ? t - by : e.key === 'PageUp' ? t + 6 : e.key === 'PageDown' ? t - 6 : null;
    if (next === null) return;
    e.preventDefault();
    ref.current.onThreshold?.(Math.min(0, Math.max(floor, Math.round(next * 10) / 10)));
  };

  return (
    <div className={`gain-history${className ? ` ${className}` : ''}`} style={{ ...style, width, height }}>
      <canvas ref={canvas} role="img" aria-label={label} style={{ width, height }} />
      <span ref={readout} className="gain-history-readout" aria-hidden="true">0.0 dB</span>
      {drag ? (
        <div className="gain-history-drag" role="slider" tabIndex={0} aria-label="Threshold" aria-orientation="vertical"
          aria-valuemin={floor} aria-valuemax={0} aria-valuenow={props.threshold} aria-valuetext={`${props.threshold!.toFixed(1)} dB`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            // Only near the line (or on its tag): a stray click on the history doesn't move the threshold.
            const r = e.currentTarget.getBoundingClientRect();
            if (!thresholdHit(e.clientY - r.top, props.threshold!, r.height, floor)) return;
            captureDrag(e);
          }}
          onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setFrom(e); }}>
          <span className="gain-history-handle" style={{ top: historyY(props.threshold!, height, floor) }}>
            {`${props.threshold!.toFixed(1)} dB`}
          </span>
        </div>
      ) : null}
    </div>
  );
}
