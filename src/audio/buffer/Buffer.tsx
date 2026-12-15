// BufferWave and TrimView: a look-back buffer you can see. New in maia-ui (not in merope), in the style of merope's
// scope @ snapshot/flow-engine (df1621e), beside ClipView and OutputScope.
//
// BufferWave: a live mini waveform of a rolling buffer (newest on the right, the empty part of the window dim), with a
// level meter beside it and a clear "sound off" state. It reads peaks() every frame it draws: 30 fps normally, 4 under
// Reduce Motion or Calm visuals, 2 in Performance mode (no glow), none when hidden, offscreen or off.
//
// TrimView: a stereo clip (L over R) with start, loop and end markers and a fade handle, each draggable and each a
// slider for the keyboard (arrows nudge, Shift for big steps, Home and End); tune and gain read out at the top.
import { useEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { addFrameClient, frameEnv, kickFrames, type FrameClient } from '../../components/frameLoop';
import { ClipView, type ClipRegion } from '../../components/ClipView';

/* ---------- maths (pure, tested) ---------- */

/** Peaks of a rolling buffer, oldest first: lo and hi per column (-1..1), `count` columns filled. */
export interface BufferPeaks { lo: ArrayLike<number>; hi: ArrayLike<number>; count: number }

/** How fast the wave redraws for the page's settings. */
export function bufferFps(e: { on: boolean; visible: boolean; hidden: boolean; reduceMotion: boolean; calm: boolean; performance: boolean }): number {
  if (!e.on || !e.visible || e.hidden) return 0;
  if (e.performance) return 2;
  if (e.reduceMotion || e.calm) return 4;
  return 30;
}

/** Fold `count` peak columns (oldest first) into `cols` drawing columns, right-aligned against a window of `capacity`
 *  columns: the newest sits at the right edge and the part of the window not yet filled is left empty (NaN). */
export function foldPeaks(p: BufferPeaks, capacity: number, cols: number): { lo: Float32Array; hi: Float32Array } {
  const lo = new Float32Array(cols).fill(Number.NaN), hi = new Float32Array(cols).fill(Number.NaN);
  const cap = Math.max(1, capacity), n = Math.min(p.count, cap, p.lo.length, p.hi.length);
  if (n <= 0 || cols <= 0) return { lo, hi };
  const per = cap / cols; // source columns per drawing column
  const start = cap - n;   // window column of the first source column
  for (let c = 0; c < cols; c++) {
    const a = Math.floor(c * per), b = Math.max(a + 1, Math.floor((c + 1) * per));
    if (b <= start) continue;
    let l = 1, h = -1;
    for (let w = Math.max(a, start); w < b; w++) { const i = w - start; if (i >= n) break; const pl = p.lo[i]!, ph = p.hi[i]!; if (pl < l) l = pl; if (ph > h) h = ph; }
    if (h >= l) { lo[c] = l; hi[c] = h; }
  }
  return { lo, hi };
}

/** A level in dBFS from a peak (0..1), floored. */
export const peakDb = (peak: number, floor = -60): number => (peak <= 0 ? floor : Math.max(floor, 20 * Math.log10(peak)));

/** Marker maths for TrimView: clamp start <= loop <= end, and the fade inside start..end. */
export interface TrimMarks { start: number; loop: number; end: number; fade: number }
export function clampMarks(m: TrimMarks, moved: keyof TrimMarks, gap = 0.002): TrimMarks {
  let { start, loop, end, fade } = m;
  const c = (v: number) => Math.min(1, Math.max(0, v));
  start = c(start); loop = c(loop); end = c(end); fade = Math.max(0, fade);
  if (moved === 'start') { start = Math.min(start, end - gap); loop = Math.max(loop, start); }
  else if (moved === 'end') { end = Math.max(end, start + gap); loop = Math.min(loop, end - gap); }
  else if (moved === 'loop') loop = Math.min(Math.max(loop, start), end - gap);
  start = c(start); end = c(end); loop = Math.min(Math.max(loop, start), end);
  fade = Math.min(fade, (end - start) / 2);
  return { start, loop, end, fade };
}

/* ---------- BufferWave ---------- */

export interface BufferWaveProps {
  /** Peaks so far, oldest first; read whenever the wave draws. */
  peaks: () => BufferPeaks | null;
  /** Columns in the full window (e.g. seconds x columns per second). */
  capacity: number;
  /** Listening now. Off shows `offText` and draws nothing. */
  on: boolean;
  /** Accessible name. */
  label: string;
  offText?: string;
  /** The current peak, 0..1, for the meter (read every frame); omit for no meter. */
  level?: () => number;
  height?: number;
  className?: string;
  style?: CSSProperties;
}

class WaveRenderer implements FrameClient {
  visible = true;
  nextAt = 0;
  constructor(private canvas: HTMLCanvasElement, public o: { peaks: () => BufferPeaks | null; capacity: number; on: boolean; level?: () => number; meter?: HTMLElement | null }) {}
  wake() { this.nextAt = 0; kickFrames(); }
  setVisible(v: boolean) { this.visible = v; this.wake(); }
  step(now: number): boolean {
    const fps = bufferFps({ on: this.o.on, visible: this.visible, hidden: typeof document !== 'undefined' && document.hidden, reduceMotion: frameEnv.reduceMotion, calm: frameEnv.calm, performance: frameEnv.performance });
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
    const ink = css.getPropertyValue('--bw-wave').trim() || css.getPropertyValue('--live').trim() || '#8affc1';
    const faint = css.getPropertyValue('--hairline-soft').trim() || 'rgba(255,255,255,.08)';
    g.fillStyle = faint; g.fillRect(0, Math.floor(h / 2), w, Math.max(1, dpr));
    const p = this.o.on ? this.o.peaks() : null;
    if (p) {
      const step = Math.max(1, Math.round(2 * dpr)), cols = Math.floor(w / step);
      const f = foldPeaks(p, this.o.capacity, cols);
      g.fillStyle = ink;
      if (!frameEnv.performance) { g.shadowColor = ink; g.shadowBlur = 4 * dpr; }
      for (let i = 0; i < cols; i++) {
        const lo = f.lo[i]!, hi = f.hi[i]!; if (Number.isNaN(lo)) continue;
        const y0 = Math.round((1 - (hi + 1) / 2) * h), y1 = Math.round((1 - (lo + 1) / 2) * h);
        g.fillRect(i * step, y0, Math.max(1, step - Math.round(dpr)), Math.max(Math.round(dpr), y1 - y0));
      }
      g.shadowBlur = 0;
    }
    const m = this.o.meter;
    if (m) { const lv = this.o.on && this.o.level ? this.o.level() : 0; m.style.setProperty('--bw-level', String(Math.max(0, Math.min(1, (peakDb(lv) + 60) / 60)))); }
  }
}

export function BufferWave({ peaks, capacity, on, label, offText = 'sound off', level, height = 44, className, style }: BufferWaveProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const r = useRef<WaveRenderer | null>(null);
  const live = useRef({ peaks, level }); live.current = { peaks, level };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const rr = new WaveRenderer(c, { peaks: () => live.current.peaks(), level: () => live.current.level?.() ?? 0, capacity, on, meter: meter.current });
    r.current = rr;
    const off = addFrameClient(c, rr);
    rr.wake();
    return () => { off(); r.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const rr = r.current; if (rr) { rr.o.capacity = capacity; rr.o.on = on; rr.wake(); } }, [capacity, on]);
  return (
    <div className={['buffer-wave', className].filter(Boolean).join(' ')} data-on={on ? '' : undefined} style={{ height, ...style }}>
      <canvas ref={canvas} role="img" aria-label={on ? label : `${label}: ${offText}`} />
      {!on && <span className="buffer-wave-off">{offText}</span>}
      {level && <span ref={meter} className="buffer-wave-meter" aria-hidden="true"><span /></span>}
    </div>
  );
}

/* ---------- TrimView ---------- */

export interface TrimViewProps {
  /** [left, right] (one channel is shown twice). */
  channels: readonly ArrayLike<number>[] | null;
  label: string;
  marks: TrimMarks;
  onMarks: (m: TrimMarks) => void;
  /** Length in seconds, for the read-outs. */
  seconds?: number;
  /** Shown at the top: tune in semitones and gain in dB (omit to leave out). */
  tune?: number;
  gain?: number;
  /** The playhead, 0..1. */
  position?: () => number | null;
  playing?: boolean;
  height?: number;
  className?: string;
}

const MARK_NAME: Record<keyof TrimMarks, string> = { start: 'Start', loop: 'Loop', end: 'End', fade: 'Fade' };

export function TrimView({ channels, label, marks, onMarks, seconds, tune, gain, position, playing, height = 132, className }: TrimViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<keyof TrimMarks | null>(null);
  const l = channels?.[0] ?? null, rr = channels?.[1] ?? l;
  const regions = useMemo<ClipRegion[]>(() => [{ start: marks.start, end: marks.end }], [marks.start, marks.end]);
  const at = (e: { clientX: number }) => { const b = box.current!.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); };
  const set = (k: keyof TrimMarks, v: number) => onMarks(clampMarks({ ...marks, [k]: k === 'fade' ? Math.max(0, v - marks.start) : v }, k));
  const down = (k: keyof TrimMarks) => (e: RPointerEvent) => { drag.current = k; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); e.preventDefault(); };
  const move = (e: RPointerEvent) => { const k = drag.current; if (k) set(k, at(e)); };
  const up = () => { drag.current = null; };
  const key = (k: keyof TrimMarks) => (e: RKeyboardEvent) => {
    const v = k === 'fade' ? marks.start + marks.fade : marks[k];
    const d = e.shiftKey ? 0.05 : 0.005;
    const to = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? v - d : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? v + d : e.key === 'Home' ? 0 : e.key === 'End' ? 1 : null;
    if (to === null) return;
    e.preventDefault(); set(k, to);
  };
  const t = (p: number) => (seconds ? `${(p * seconds).toFixed(2)} s` : `${Math.round(p * 100)}%`);
  const handle = (k: keyof TrimMarks) => {
    const p = k === 'fade' ? marks.start + marks.fade : marks[k];
    return (
      <span key={k} className="trim-mark" data-mark={k} style={{ left: `${p * 100}%` }} role="slider" tabIndex={0}
        aria-label={`${MARK_NAME[k]} marker`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 1000) / 10} aria-valuetext={k === 'fade' ? `fade ${t(marks.fade)}` : t(p)}
        onPointerDown={down(k)} onKeyDown={key(k)}>
        <span className="trim-mark-flag">{k === 'fade' ? '◢' : MARK_NAME[k][0]}</span>
      </span>
    );
  };
  return (
    <div className={['trim-view', className].filter(Boolean).join(' ')}>
      <div className="trim-readout" aria-live="off">
        <span><b>Start</b> {t(marks.start)}</span>
        <span><b>Loop</b> {t(marks.loop)}</span>
        <span><b>End</b> {t(marks.end)}</span>
        {tune !== undefined && <span className="accent-value" data-accent="1"><b>Tune</b> {tune > 0 ? '+' : ''}{tune.toFixed(1)} st</span>}
        {gain !== undefined && <span className="accent-value" data-accent="2"><b>Gain</b> {gain > 0 ? '+' : ''}{gain.toFixed(1)} dB</span>}
      </div>
      <div ref={box} className="trim-stage" style={{ height }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="trim-ch"><span className="trim-ch-name" aria-hidden="true">L</span><ClipView channels={l ? [l] : null} label={`${label}, left`} height={height / 2 - 1} regions={regions} position={position} playing={playing} /></div>
        <div className="trim-ch"><span className="trim-ch-name" aria-hidden="true">R</span><ClipView channels={rr ? [rr] : null} label={`${label}, right`} height={height / 2 - 1} regions={regions} position={position} playing={playing} /></div>
        <span className="trim-out" style={{ left: 0, width: `${marks.start * 100}%` }} aria-hidden="true" />
        <span className="trim-out" style={{ left: `${marks.end * 100}%`, right: 0 }} aria-hidden="true" />
        <svg className="trim-fade" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
          style={{ left: `${marks.start * 100}%`, width: `${marks.fade * 100}%` }}><path d="M0 100 L100 0" /></svg>
        {(['start', 'loop', 'end', 'fade'] as const).map(handle)}
      </div>
    </div>
  );
}
