// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// ClipView: a recorded clip's waveform (a sample, a loop, a chopped break, a capture) in one canvas, with markers
// (slice lines), tinted regions (e.g. reversed or stuttered slices), a selected region and a glowing playhead.
// The waveform, markers and tints are drawn once into an offscreen layer, rebuilt only when the clip, size, palette or
// regions change; while playing each frame is one drawImage, a glow on the region under the playhead and the playhead
// itself (30 fps cap, shared ticker, paused offscreen, in a hidden tab and when nothing plays). Comfort: Reduce Motion
// moves the playhead at 4 fps with no glow pulse; Performance mode draws a flat fill and a thin playhead at 8 fps.
// Brand-neutral: colours from the `palette` prop or the --cv-* custom properties (accent tokens by default).
import { useEffect, useRef, type CSSProperties } from 'react';
import { addFrameClient, frameEnv, kickFrames, type FrameClient } from '../../components/frameLoop';

export interface ClipPalette {
  /** Two to six colours swept left to right through the waveform. */
  stops: readonly string[];
  /** The playhead and bright edges. */
  core?: string;
  /** Marker lines and the centre line. */
  dim?: string;
}

export interface ClipRegion {
  /** 0..1 of the clip. */
  start: number;
  end: number;
  /** A colour for this region's waveform and a faint wash (e.g. reversed slices). */
  tint?: string;
  /** Draw this region's waveform faded (e.g. a muted slice). */
  faded?: boolean;
}

export interface ClipPeaks { lo: Float32Array; hi: Float32Array }

/** Min and max per column over all channels: `cols` columns across the clip. Pure; reuses `out` when it fits. */
export function clipPeaks(channels: readonly ArrayLike<number>[], cols: number, out?: ClipPeaks): ClipPeaks {
  const n = Math.max(0, Math.floor(cols));
  const p = out && out.lo.length === n ? out : { lo: new Float32Array(n), hi: new Float32Array(n) };
  const len = channels.reduce((m, c) => Math.max(m, c.length), 0);
  for (let x = 0; x < n; x++) {
    const s = Math.floor((x * len) / n), e = Math.max(s + 1, Math.floor(((x + 1) * len) / n));
    let lo = 0, hi = 0;
    for (const ch of channels) for (let i = s; i < e && i < ch.length; i++) { const v = ch[i]!; if (v < lo) lo = v; if (v > hi) hi = v; }
    p.lo[x] = lo; p.hi[x] = hi;
  }
  return p;
}

/** The index of the region holding position `p` (0..1), or -1. */
export function regionAt(regions: readonly ClipRegion[], p: number): number {
  for (let i = 0; i < regions.length; i++) { const r = regions[i]!; if (p >= r.start && p < r.end) return i; }
  return -1;
}

/** Frames per second for the playhead: 0 when nothing plays or it can't be seen. */
export function clipFps(e: { playing: boolean; visible: boolean; hidden: boolean; reduceMotion: boolean; performance: boolean }): number {
  if (!e.playing || !e.visible || e.hidden) return 0;
  if (e.performance) return 8;
  if (e.reduceMotion) return 4;
  return 30;
}

type G = CanvasRenderingContext2D;

export interface ClipRendererOptions {
  channels: readonly ArrayLike<number>[] | null;
  markers?: readonly number[];
  regions?: readonly ClipRegion[];
  selected?: number;
  /** The playhead, 0..1, or null when stopped. Read every frame. */
  position?: () => number | null;
  palette?: ClipPalette;
  performance?: boolean;
}

export class ClipRenderer implements FrameClient {
  private g: G | null;
  private layer: HTMLCanvasElement | OffscreenCanvas | null = null;
  private w = 0; private h = 0; private dpr = 1;
  private dirty = true;
  private visible = true;
  private nextAt = 0;
  private drewStill = false;
  private peaks: ClipPeaks | undefined;
  private core = '#fff'; private dim = 'rgba(255,255,255,0.3)'; private stops: readonly string[] = [];
  private wasPlain = false;
  private ro: ResizeObserver | null = null;
  private off: () => void;
  costMs = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private opts: ClipRendererOptions) {
    this.g = canvas.getContext('2d');
    if (typeof ResizeObserver === 'function') { this.ro = new ResizeObserver(() => { this.dirty = true; this.wake(); }); this.ro.observe(canvas); }
    this.off = addFrameClient(canvas, this);
    this.wake();
  }

  update(o: Partial<ClipRendererOptions>) {
    if (o.channels !== undefined && o.channels !== this.opts.channels) this.dirty = true;
    if (o.markers !== undefined && o.markers !== this.opts.markers) this.dirty = true;
    if (o.regions !== undefined && o.regions !== this.opts.regions) this.dirty = true;
    if (o.palette !== undefined && o.palette !== this.opts.palette) this.dirty = true;
    if (o.performance !== undefined && o.performance !== this.opts.performance) this.dirty = true;
    this.opts = { ...this.opts, ...o };
    this.wake();
  }
  wake() { this.drewStill = false; this.nextAt = 0; kickFrames(); }
  setVisible(v: boolean) { if (v !== this.visible) { this.visible = v; this.wake(); } }
  dispose() { this.off(); this.ro?.disconnect(); }

  private plain() { return this.opts.performance ?? frameEnv.performance; }

  step(now: number): boolean {
    const pos = this.opts.position?.() ?? null;
    const fps = clipFps({ playing: pos !== null, visible: this.visible, hidden: typeof document !== 'undefined' && document.hidden,
      reduceMotion: frameEnv.reduceMotion, performance: this.plain() });
    if (fps === 0) {
      if (!this.drewStill) { this.drewStill = true; this.draw(now, pos); }
      return false; // wake() (play, comfort, visibility, resize) starts it again
    }
    if (now >= this.nextAt) {
      this.nextAt = now + 1000 / fps - 4;
      const t0 = performance.now();
      this.draw(now, pos);
      this.costMs = this.costMs * 0.9 + (performance.now() - t0) * 0.1;
    }
    return true;
  }

  private newLayer(w: number, h: number): HTMLCanvasElement | OffscreenCanvas | null {
    if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
    if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    return null;
  }

  /** Rebuild the still layer: waveform, tints, markers. */
  private build() {
    const c = this.canvas;
    this.dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    this.w = c.width = Math.max(1, Math.round(c.clientWidth * this.dpr));
    this.h = c.height = Math.max(1, Math.round(c.clientHeight * this.dpr));
    const css = typeof getComputedStyle === 'function' ? getComputedStyle(c) : null;
    const v = (n: string, d: string) => css?.getPropertyValue(n).trim() || d;
    const p = this.opts.palette;
    this.stops = p?.stops.length ? p.stops : [v('--cv-1', '#8fb3ff'), v('--cv-2', '#c79bff'), v('--cv-3', '#8fb3ff'), v('--cv-4', '#c79bff')];
    this.core = p?.core ?? v('--cv-core', '#f6f6f3');
    this.dim = p?.dim ?? v('--cv-dim', 'rgba(246,246,243,0.3)');
    this.dirty = false;
    const { w, h, dpr } = this;
    if (!this.layer || this.layer.width !== w || this.layer.height !== h) this.layer = this.newLayer(w, h);
    const L = this.layer?.getContext('2d') as G | null;
    if (!L) return;
    L.clearRect(0, 0, w, h);
    const plain = this.plain();
    this.wasPlain = plain;
    const mid = h / 2, amp = h * 0.46;
    const regions = this.opts.regions ?? [];
    // tinted washes behind the wave
    for (const r of regions) {
      if (!r.tint) continue;
      L.globalAlpha = plain ? 0.08 : 0.1; L.fillStyle = r.tint;
      L.fillRect(Math.round(r.start * w), 0, Math.round((r.end - r.start) * w), h);
    }
    L.globalAlpha = 0.35; L.fillStyle = this.dim; L.fillRect(0, Math.round(mid), w, Math.max(1, Math.round(dpr * 0.5)));
    L.globalAlpha = 1;
    const ch = this.opts.channels;
    if (ch && ch.length) {
      this.peaks = clipPeaks(ch, w, this.peaks);
      const { lo, hi } = this.peaks;
      const sheen = L.createLinearGradient(0, 0, w, 0);
      this.stops.forEach((s, i) => sheen.addColorStop(this.stops.length > 1 ? i / (this.stops.length - 1) : 0, s));
      const shape = (x0: number, x1: number) => {
        L.beginPath();
        for (let x = x0; x < x1; x++) L.lineTo(x + 0.5, mid - hi[x]! * amp);
        for (let x = x1 - 1; x >= x0; x--) L.lineTo(x + 0.5, mid - lo[x]! * amp);
        L.closePath();
      };
      const paint = (x0: number, x1: number, fill: CanvasGradient | string, faded: boolean) => {
        if (x1 <= x0) return;
        shape(x0, x1);
        if (plain) { L.globalAlpha = faded ? 0.3 : 0.85; L.fillStyle = fill; L.fill(); L.globalAlpha = 1; return; }
        L.globalAlpha = faded ? 0.08 : 0.2; L.strokeStyle = fill; L.lineWidth = 4 * dpr; L.lineJoin = 'round'; L.stroke(); // soft glow
        L.globalAlpha = faded ? 0.22 : 0.62; L.fillStyle = fill; L.fill();
        L.globalAlpha = faded ? 0.35 : 0.95; L.lineWidth = Math.max(1, 0.8 * dpr); L.stroke();
        L.globalAlpha = 1;
      };
      // the clip in the sweep, then each tinted or faded region over it in its own colour
      const special = regions.filter((r) => r.tint || r.faded);
      if (!special.length) paint(0, w, plain ? this.core : sheen, false);
      else {
        let x = 0;
        const sorted = [...special].sort((a, b) => a.start - b.start);
        for (const r of sorted) {
          const a = Math.max(x, Math.round(r.start * w)), b = Math.min(w, Math.round(r.end * w));
          paint(x, a, plain ? this.core : sheen, false);
          paint(a, b, r.tint ?? (plain ? this.core : sheen), !!r.faded);
          x = Math.max(x, b);
        }
        paint(x, w, plain ? this.core : sheen, false);
      }
    }
    // markers: faint hairlines
    L.globalAlpha = 0.5; L.fillStyle = this.dim;
    const mw = Math.max(1, Math.round(dpr * 0.75));
    for (const m of this.opts.markers ?? []) L.fillRect(Math.round(m * w), 0, mw, h);
    L.globalAlpha = 1;
  }

  private draw(now: number, pos: number | null) {
    const g = this.g;
    if (!g) return;
    if (this.dirty || this.wasPlain !== this.plain()) this.build();
    const { w, h, dpr } = this;
    g.clearRect(0, 0, w, h);
    const regions = this.opts.regions ?? [];
    const sel = this.opts.selected ?? -1;
    const plain = this.plain();
    const r0 = regions[sel];
    if (r0) {
      g.globalAlpha = plain ? 0.12 : 0.1; g.fillStyle = this.core;
      g.fillRect(Math.round(r0.start * w), 0, Math.round((r0.end - r0.start) * w), h);
      g.globalAlpha = 0.7;
      g.fillRect(Math.round(r0.start * w), h - Math.max(2, Math.round(2 * dpr)), Math.round((r0.end - r0.start) * w), Math.max(2, Math.round(2 * dpr)));
      g.globalAlpha = 1;
    }
    if (this.layer) g.drawImage(this.layer, 0, 0);
    if (pos === null) return;
    const x = Math.round(pos * w);
    if (!plain) {
      // a soft glow on the region under the playhead: its slice of the still layer again, added on top
      const k = regionAt(regions, pos), r = regions[k];
      if (r && this.layer) {
        const a = Math.round(r.start * w), b = Math.max(a + 1, Math.round(r.end * w));
        const pulse = frameEnv.reduceMotion ? 0.45 : 0.35 + 0.15 * Math.sin(now / 160);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = pulse;
        g.drawImage(this.layer, a, 0, b - a, h, a, 0, b - a, h);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.07; g.fillStyle = this.core; g.fillRect(a, 0, b - a, h);
      }
      g.globalAlpha = 0.18; g.fillStyle = this.stops[0] ?? this.core; g.fillRect(x - 4 * dpr, 0, 8 * dpr, h);
      g.globalAlpha = 0.35; g.fillRect(x - 1.5 * dpr, 0, 3 * dpr, h);
    }
    g.globalAlpha = 1; g.fillStyle = this.core; g.fillRect(x - Math.round(dpr * 0.5), 0, Math.max(1, Math.round(dpr)), h);
  }
}

export interface ClipViewProps {
  /** The clip's channels (e.g. [left, right]); null shows an empty screen. */
  channels: readonly ArrayLike<number>[] | null;
  /** Accessible name, e.g. "The break, sixteen slices". */
  label: string;
  /** Height in px (default 120). */
  height?: number;
  /** Marker positions, 0..1 (slice lines). */
  markers?: readonly number[];
  /** Regions, 0..1, optionally tinted or faded; the one under the playhead glows. */
  regions?: readonly ClipRegion[];
  /** Index of the selected region (washed and underlined). */
  selected?: number;
  /** The playhead, 0..1, or null when stopped. Read every frame. */
  position?: () => number | null;
  /** Colours; else the --cv-* custom properties. */
  palette?: ClipPalette;
  /** Force Performance mode; else <html data-performance="on">. */
  performance?: boolean;
  /** A small caption in the corner. */
  caption?: string;
  /** Wakes the playhead loop when playback starts (pass the playing flag). */
  playing?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ClipView({
  channels, label, height = 120, markers, regions, selected, position, palette, performance, caption, playing, className, style,
}: ClipViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const r = useRef<ClipRenderer | null>(null);
  const pos = useRef(position);
  pos.current = position;
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const rr = new ClipRenderer(c, { channels, markers, regions, selected, palette, performance, position: () => pos.current?.() ?? null });
    r.current = rr;
    return () => { rr.dispose(); r.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { r.current?.update({ channels, markers, regions, selected, palette, performance }); }, [channels, markers, regions, selected, palette, performance, playing]);
  return (
    <div className={['clip-view', className].filter(Boolean).join(' ')} style={{ height, ...style }} data-performance={performance ? 'on' : undefined}>
      <canvas ref={canvas} role="img" aria-label={`${label}${channels ? '' : ', empty'}`} />
      {caption ? <span className="clip-view-caption" aria-hidden="true">{caption}</span> : null}
    </div>
  );
}
