// maia-ui WavetableView: one frame of a wavetable drawn in ScopeFrame, not in merope (style of merope @
// snapshot/flow-engine (df1621e)); ported 15 Dec 2026 from ozo modules/synths/wavetable/TableView.tsx @ ozo 02061b9.
// The frame at the position is drawn bright, with nine frames across the table faint behind it, so the table's shape shows.
import { useEffect, useRef } from 'react';
import { ScopeFrame } from '../scope-frame/ScopeFrame';

export interface WavetableViewProps {
  /** The table's frames, first to last. Each is one single cycle of samples (any length, -1..1). */
  frames: readonly ArrayLike<number>[];
  /** Where in the table, 0 (first frame) to 1 (last). Between two frames the view crossfades them. */
  position: number;
  /** The table's name, shown in the corner before the frame number ("Basic morph"). */
  name?: string;
  /** How many steps of faint frames sit behind (drawn at 0, 1/n ... 1). Default 8, so nine; 0 for none. */
  ghosts?: number;
  /** Height in px. Default 130. */
  height?: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The frame at `position` (0..1): the two nearest frames crossfaded, as a wavetable oscillator reads them. The
 *  result is as long as the first frame. Empty when there are no frames. */
export function frameAtPosition(frames: readonly ArrayLike<number>[], position: number): Float32Array {
  const n = frames.length;
  if (!n) return new Float32Array(0);
  const x = clamp01(position) * (n - 1);
  const i0 = Math.floor(x), i1 = Math.min(n - 1, i0 + 1), fr = x - i0;
  const a = frames[i0]!, b = frames[i1]!;
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = (a[i] ?? 0) * (1 - fr) + (b[i] ?? a[i] ?? 0) * fr;
  return out;
}

/** The frame number a person reads, 1-based: position 0 is frame 1, position 1 is the last frame. */
export const frameNumber = (position: number, count: number): number => Math.round(clamp01(position) * Math.max(0, count - 1)) + 1;

/** The corner caption: "Basic morph · frame 32 of 64" (or just "Frame 32 of 64" without a name). */
export function wavetableCaption(name: string | undefined, position: number, count: number): string {
  const frame = `frame ${frameNumber(position, count)} of ${count}`;
  return name ? `${name} · ${frame}` : frame[0]!.toUpperCase() + frame.slice(1);
}

/** The current wavetable frame in a ScopeFrame. Nothing moves on its own: it redraws only when the frames, the
 *  position or the size change, so there is no motion to reduce. The trace is the theme's ink. */
export function WavetableView({ frames, position, name, ghosts = 8, height = 130 }: WavetableViewProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    const w = (c.width = c.clientWidth * dpr), h = (c.height = c.clientHeight * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, w, h);
    if (!frames.length) return;
    const ink = getComputedStyle(c).getPropertyValue('--ink').trim() || '#eee';
    // One frame as a line across the width, peaks at 42% of the height either side of the middle.
    const draw = (pos: number, alpha: number, width: number) => {
      const f = frameAtPosition(frames, pos);
      if (!f.length) return;
      g.globalAlpha = alpha; g.lineWidth = width * dpr; g.strokeStyle = ink;
      g.beginPath();
      for (let x = 0; x < w; x++) { const y = h / 2 - f[Math.floor((x / w) * f.length)]! * h * 0.42; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    };
    if (ghosts > 0) for (let i = 0; i <= ghosts; i++) draw(i / ghosts, 0.08, 1);
    draw(position, 0.95, 1.6);
    g.globalAlpha = 1;
  }, [frames, position, ghosts, height]);
  const caption = wavetableCaption(name, position, frames.length);
  return (
    <div className="wavetable-view" role="img" aria-label={`Wavetable, ${caption}`}>
      <ScopeFrame canvasRef={ref} height={height} label={caption} />
    </div>
  );
}
