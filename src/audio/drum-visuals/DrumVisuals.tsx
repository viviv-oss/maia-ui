// maia-ui DrumVisuals: four drum and percussion views, not in merope (style of merope @ snapshot/flow-engine (df1621e));
// ported 15 Dec 2026 from ozo modules/tumut/visuals.tsx (with the numbers it needed from tumut/model.ts and the hit
// binning from tumut/hitShape.ts) @ ozo 02061b9. Pure and store-free: every view draws only from the props it is given.
//   TailSpark    one voice's decay as a sparkline: length is the decay, fill follows tone, a flat top is drive, the hook is tune
//   DrumStage    the stereo stage: across is pan, toward the front is louder, size is decay, ring is drive, the tick is tune
//   HitAnatomy   one hit's real shape (samples you render), with a handle for every sound control
//   WeightRuler  each step's weight as a bar, its onset pushed by swing, split ticks for ratchets
// Every handle is a keyboard control: a slider (or, on the stage, a focusable voice) with a name and its value.
import { type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode, useMemo, useRef } from 'react';
import { useReducedMotion } from '../../components/Effects';
import { captureDrag } from '../../lib/dragLock';

/* ---------------------------------------------------------------------------------------------------------------
   Ranges, units and the numbers the views draw from (pure; exported for tests and for callers).
   --------------------------------------------------------------------------------------------------------------- */

/** The sound controls a drum voice has. `extra` is a voice's own extra (a kick's click, a snare's snap). */
export type DrumParamKey = 'tune' | 'decay' | 'tone' | 'level' | 'pan' | 'drive' | 'punch' | 'extra';

/** A control's range. `log` moves on a log curve (decay); `unit` says how its value reads. */
export interface DrumRange {
  min: number;
  max: number;
  step: number;
  log?: boolean;
  unit?: 'st' | 's' | 'pan' | '%';
}

/** The default ranges: tune in semitones, decay in seconds (time to -60 dB, on a log curve), pan -1 (left) to 1
 *  (right), the rest 0 to 1. Pass `ranges` to any view to change one. */
export const DRUM_RANGES: Readonly<Record<DrumParamKey, DrumRange>> = {
  tune: { min: -24, max: 24, step: 0.1, unit: 'st' },
  decay: { min: 0.01, max: 4, step: 0.001, log: true, unit: 's' },
  tone: { min: 0, max: 1, step: 0.01, unit: '%' },
  level: { min: 0, max: 1, step: 0.01, unit: '%' },
  pan: { min: -1, max: 1, step: 0.01, unit: 'pan' },
  drive: { min: 0, max: 1, step: 0.01, unit: '%' },
  punch: { min: 0, max: 1, step: 0.01, unit: '%' },
  extra: { min: 0, max: 1, step: 0.01, unit: '%' },
};

export type DrumRanges = Partial<Record<DrumParamKey, DrumRange>>;
const rangeOf = (key: DrumParamKey, ranges?: DrumRanges): DrumRange => ranges?.[key] ?? DRUM_RANGES[key];

/** One voice's sound, as the views read it. `punch` and `extra` are optional: a view shows their handles only when set. */
export interface DrumVoiceSound {
  tune: number;
  decay: number;
  tone: number;
  level: number;
  pan: number;
  drive: number;
  punch?: number;
  extra?: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A value's position 0..1 along its control (log ranges move on a log curve). */
export function toUnit(r: DrumRange, v: number): number {
  return r.log && r.min > 0 ? Math.log(v / r.min) / Math.log(r.max / r.min) : (v - r.min) / (r.max - r.min || 1);
}

/** A position 0..1 back to a value, snapped to the step and kept in range. */
export function fromUnit(r: DrumRange, u: number): number {
  const c = clamp(u, 0, 1);
  const raw = r.log && r.min > 0 ? r.min * Math.pow(r.max / r.min, c) : r.min + c * (r.max - r.min);
  const st = r.step || 0.001;
  return clamp(Number((Math.round((raw - r.min) / st) * st + r.min).toFixed(6)), r.min, r.max);
}

/** One key press: a twentieth of the control (Shift: a hundredth), along its curve. */
export function nudgeValue(r: DrumRange, v: number, direction: number, fine = false): number {
  return fromUnit(r, toUnit(r, v) + direction * (fine ? 0.01 : 0.05));
}

/** A value as it is read and spoken: "+3.0 st", "380 ms", "20L", "70 %". */
export function formatDrum(r: DrumRange, v: number): string {
  if (r.unit === 'st') return `${v > 0 ? '+' : ''}${v.toFixed(1)} st`;
  if (r.unit === 'pan') return Math.abs(v) < 0.01 ? 'C' : `${Math.round(Math.abs(v) * 100)}${v < 0 ? 'L' : 'R'}`;
  if (r.unit === 's') return v >= 1 ? `${v.toFixed(2)} s` : `${Math.round(v * 1000)} ms`;
  if (r.unit === '%') return `${Math.round(v * 100)} %`;
  return v.toFixed(2);
}

/** How late swing plays step `i`, as a share of one step. Swing runs 0.5 (straight) to 0.75 (the hardest shuffle);
 *  only every second step moves, up to half a step late. */
export const swingShare = (i: number, swing: number): number => (i % 2 === 1 ? clamp(swing - 0.5, 0, 0.25) * 2 : 0);

/** How heavy each of the five step levels looks: off, ghost, soft, hit, accent. */
export const DRUM_LEVEL_WEIGHT: readonly number[] = [0, 0.25, 0.5, 0.75, 1];

/** One lane of a pattern, for stepWeights: the voice's level (0..1) and its steps (level 0..4, chance 0..1, ratchet 1..4). */
export interface DrumLane {
  level: number;
  steps: readonly { level: number; chance?: number; ratchet?: number }[];
}

/** For each step: how much is happening (level weight × the voice's level × chance, summed over lanes) and the most
 *  ratchets there. Feed it to WeightRuler. */
export function stepWeights(lanes: readonly DrumLane[], length: number): { weight: number; ratchet: number }[] {
  return Array.from({ length }, (_, i) => {
    let weight = 0, ratchet = 1;
    for (const lane of lanes) {
      const s = lane.steps[i];
      if (!s || s.level <= 0) continue;
      weight += (DRUM_LEVEL_WEIGHT[clamp(Math.round(s.level), 0, 4)] ?? 0) * lane.level * clamp(s.chance ?? 1, 0, 1);
      ratchet = Math.max(ratchet, s.ratchet ?? 1);
    }
    return { weight, ratchet };
  });
}

/** The heaviest steps (1-based, at most `n`, only those with any weight), heaviest first. */
export function heaviestSteps(steps: readonly { weight: number }[], n = 2): number[] {
  return steps.map((s, i) => [i, s.weight] as const).sort((a, b) => b[1] - a[1]).filter((x) => x[1] > 0).slice(0, n).map(([i]) => i + 1);
}

/** A hit's shape for drawing: the signed extremes and the peak of each of `bins` equal slices of the samples. */
export interface HitEnvelope {
  /** Seconds the samples span. */
  seconds: number;
  min: Float32Array;
  max: Float32Array;
  peaks: Float32Array;
}

/** Bins one rendered hit (mono samples, -1..1) into `bins` slices. Pure: render the hit however you like, then pass it. */
export function hitEnvelope(samples: ArrayLike<number>, sampleRate: number, bins = 220): HitEnvelope {
  const n = samples.length;
  const min = new Float32Array(bins), max = new Float32Array(bins), peaks = new Float32Array(bins);
  for (let i = 0; i < n; i++) {
    const b = Math.min(bins - 1, Math.floor((i / n) * bins));
    const x = samples[i] ?? 0;
    if (x < min[b]!) min[b] = x;
    if (x > max[b]!) max[b] = x;
    peaks[b] = Math.max(peaks[b]!, Math.abs(x));
  }
  return { seconds: Math.max(0.001, n / (sampleRate || 1)), min, max, peaks };
}

/* ---------------------------------------------------------------------------------------------------------------
   Shared pieces: pointer drags in SVG and the slider handle.
   --------------------------------------------------------------------------------------------------------------- */

/** Pointer drag on an SVG element: reports the pointer as 0..1 of the drawing, so it works at any scale. */
function dragProps(fn: (fx: number, fy: number) => void, onStart?: (e: RPointerEvent<SVGElement>) => void) {
  const at = (e: RPointerEvent<SVGElement>) => {
    const svg = e.currentTarget.ownerSVGElement ?? (e.currentTarget as unknown as SVGSVGElement);
    const r = svg.getBoundingClientRect();
    fn(clamp((e.clientX - r.left) / (r.width || 1), 0, 1), clamp((e.clientY - r.top) / (r.height || 1), 0, 1));
  };
  return {
    onPointerDown: (e: RPointerEvent<SVGElement>) => { captureDrag(e); onStart?.(e); at(e); },
    onPointerMove: (e: RPointerEvent<SVGElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e); },
    onPointerUp: (e: RPointerEvent<SVGElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); },
  };
}

/** Arrow keys (Shift: fine), Home and End for a slider handle. Returns the new value, or null for any other key. */
function sliderKey(e: KeyboardEvent<SVGElement>, r: DrumRange, v: number): number | null {
  const k = e.key;
  const dir = k === 'ArrowRight' || k === 'ArrowUp' ? 1 : k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 0;
  if (dir) return nudgeValue(r, v, dir, e.shiftKey);
  if (k === 'Home') return r.min;
  if (k === 'End') return r.max;
  return null;
}

type HandleShape = 'diamond' | 'square' | 'triangle' | 'circle' | 'pill' | 'cross' | 'ring' | 'bar';

interface HandleProps {
  name: string; range: DrumRange; value: number; x: number; y: number; shape: HandleShape;
  /** Called with the pointer as 0..1 of the drawing; returns the new value. */
  toValue: (fx: number, fy: number) => number;
  onChange?: (v: number) => void;
}

/** One handle on Hit Anatomy: a slider with a name and a value, dragged or nudged with the keys. */
function Handle({ name, range, value, x, y, shape, toValue, onChange }: HandleProps) {
  const text = formatDrum(range, value);
  const shapes: Record<HandleShape, ReactNode> = {
    diamond: <polygon points={`${x},${y - 11} ${x + 11},${y} ${x},${y + 11} ${x - 11},${y}`} />,
    square: <rect x={x - 9} y={y - 9} width={18} height={18} rx={3} />,
    triangle: <polygon points={`${x},${y - 11} ${x + 11},${y + 9} ${x - 11},${y + 9}`} />,
    circle: <circle cx={x} cy={y} r={9} />,
    pill: <rect x={x - 22} y={y - 7} width={44} height={14} rx={7} />,
    cross: <path d={`M${x - 10},${y} H${x + 10} M${x},${y - 10} V${y + 10}`} strokeWidth={3} />,
    ring: <circle cx={x} cy={y} r={9} fill="none" strokeWidth={3} />,
    bar: <rect x={x - 5} y={y - 8} width={10} height={16} rx={2} />,
  };
  const key = (e: KeyboardEvent<SVGElement>) => {
    if (!onChange) return;
    const next = sliderKey(e, range, value);
    if (next === null) return;
    e.preventDefault(); e.stopPropagation();
    onChange(next);
  };
  return (
    <g className="dv-handle" tabIndex={0} role="slider" aria-label={`${name}, ${text}`} aria-valuemin={range.min} aria-valuemax={range.max}
      aria-valuenow={value} aria-valuetext={text} aria-readonly={onChange ? undefined : true} onKeyDown={key}
      {...(onChange ? dragProps((fx, fy) => onChange(toValue(fx, fy))) : {})}>
      <circle cx={x} cy={y} r={16} className="dv-hit" />
      {shapes[shape]}
    </g>
  );
}

/* ---------------------------------------------------------------------------------------------------------------
   A. TailSpark
   --------------------------------------------------------------------------------------------------------------- */

export interface TailSparkProps {
  /** The voice's name, read in the label ("Kick tail: …"). */
  label: string;
  /** Seconds to -60 dB: the sparkline's length. */
  decay: number;
  /** 0..1: how full the tail is filled. */
  tone: number;
  /** 0..1: a flat top on the tail. */
  drive: number;
  /** Semitones: the hook at the start bends up or down. */
  tune: number;
  /** 0..1, optional: a pitch punch adds to the hook. */
  punch?: number;
  /** Given, the end of the tail is a decay slider (drag it, or arrows with Shift for fine). */
  onDecayChange?: (seconds: number) => void;
  ranges?: DrumRanges;
  w?: number;
  h?: number;
}

/** A voice's tail as a sparkline on its lane. */
export function TailSpark({ label, decay, tone, drive, tune, punch = 0, onDecayChange, ranges, w = 150, h = 26 }: TailSparkProps) {
  const R = { tune: rangeOf('tune', ranges), decay: rangeOf('decay', ranges), tone: rangeOf('tone', ranges), drive: rangeOf('drive', ranges) };
  const L = 10 + clamp(toUnit(R.decay, decay), 0, 1) * (w - 18);
  const ceil = 3 + clamp(drive, 0, 1) * (h * 0.45);
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) pts.push(`${(6 + (i / 40) * (L - 6)).toFixed(1)},${Math.max(ceil, 3 + (h - 6) * (1 - Math.exp(-5 * (i / 40)))).toFixed(1)}`);
  const hook = clamp(tune / 24 + punch * 0.6, -1, 1) * (h / 2 - 3);
  const decayText = formatDrum(R.decay, decay);
  const decayKey = (e: KeyboardEvent<SVGElement>) => {
    if (!onDecayChange) return;
    const next = sliderKey(e, R.decay, decay);
    if (next === null) return;
    e.preventDefault(); e.stopPropagation();
    onDecayChange(next);
  };
  return (
    <svg className="dv-tail" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role={onDecayChange ? 'group' : 'img'}
      aria-label={`${label} tail: decay ${decayText}, tone ${formatDrum(R.tone, tone)}, drive ${formatDrum(R.drive, drive)}, tune ${formatDrum(R.tune, tune)}`}>
      <path d={`M6,${h - 3} L6,${ceil} L${pts.join(' L')} L${L},${h - 3} Z`} className="dv-tail-fill" style={{ opacity: 0.25 + clamp(tone, 0, 1) * 0.75 }} />
      <polyline points={`6,${ceil} ${pts.join(' ')}`} className="dv-tail-line" />
      {drive > 0.02 ? <line x1={6} x2={6 + (L - 6) * 0.3} y1={ceil} y2={ceil} className="dv-tail-drive" /> : null}
      <path d={`M2,${h / 2 - hook} Q4,${h / 2} 6,${ceil}`} className="dv-tail-hook" />
      {onDecayChange ? (
        <g className="dv-tail-handle" tabIndex={0} role="slider" aria-label={`${label} decay, ${decayText}`} aria-valuemin={R.decay.min}
          aria-valuemax={R.decay.max} aria-valuenow={decay} aria-valuetext={decayText} onKeyDown={decayKey}
          {...dragProps((fx) => onDecayChange(fromUnit(R.decay, (fx * w - 10) / (w - 18))))}>
          <circle cx={L} cy={h - 3} r={5} className="dv-knob" />
        </g>
      ) : null}
    </svg>
  );
}

/* ---------------------------------------------------------------------------------------------------------------
   B. DrumStage
   --------------------------------------------------------------------------------------------------------------- */

/** One voice on the stage. */
export interface DrumStageVoice {
  id: string;
  /** Its full name, read aloud ("Kick"). */
  label: string;
  /** A short name drawn on its token ("BD"); the label when not given. */
  short?: string;
  /** -1 (left) to 1 (right). */
  pan: number;
  /** 0..1: how far toward the front (louder) it sits. */
  level: number;
  /** Seconds: the token's size. */
  decay: number;
  /** 0..1: the ring's weight. */
  drive?: number;
  /** Semitones: the tick's lean. */
  tune?: number;
  /** Any CSS colour for its ring; the stage's glow when not given. */
  colour?: string;
}

export type DrumStageKey = 'pan' | 'level' | 'decay' | 'drive' | 'tune';

export interface DrumStageProps {
  voices: readonly DrumStageVoice[];
  /** The voice drawn on top, with a dashed ring. */
  selected?: string | null;
  onSelect?: (id: string) => void;
  /** A drag or a key moved one of a voice's values. Called once per value (a move sends pan, then level). */
  onChange?: (id: string, key: DrumStageKey, value: number) => void;
  /** Enter or a double-click: open that voice's controls. */
  onOpen?: (id: string) => void;
  /** Voices sounding now (a short flash). Ignored under Reduce Motion, which shows `hits` counts instead. */
  lit?: ReadonlySet<string> | readonly string[];
  /** How many times each voice has played, shown under its token when motion is reduced. */
  hits?: Readonly<Record<string, number>>;
  /** Force Reduce Motion on or off; by default it follows the OS and the comfort setting. */
  reduced?: boolean;
  ranges?: DrumRanges;
  w?: number;
  h?: number;
}

/** The stereo stage. Drag a voice to move it; Shift-drag tunes it, Alt-drag drives it, dragging its rim sets decay.
 *  Keys on a focused voice: arrows move it (Shift for fine), T and Shift+T tune, D and Shift+D decay, Enter opens it. */
export function DrumStage({ voices, selected = null, onSelect, onChange, onOpen, lit, hits, reduced, ranges, w = 820, h = 300 }: DrumStageProps) {
  const osReduced = useReducedMotion();
  const still = reduced ?? osReduced;
  const litSet = lit instanceof Set ? lit : new Set(lit as readonly string[] | undefined);
  const px = 44, py = 34;
  const drag = useRef<{ mode: 'move' | 'tune' | 'drive' | 'decay'; id: string } | null>(null);
  const R = { pan: rangeOf('pan', ranges), level: rangeOf('level', ranges), decay: rangeOf('decay', ranges), drive: rangeOf('drive', ranges), tune: rangeOf('tune', ranges) };
  const pos = (v: DrumStageVoice) => ({ x: px + clamp(toUnit(R.pan, v.pan), 0, 1) * (w - 2 * px), y: py + clamp(toUnit(R.level, v.level), 0, 1) * (h - 2 * py) });
  const radius = (v: DrumStageVoice) => 12 + clamp(toUnit(R.decay, v.decay), 0, 1) * 22;
  const order = [...voices].sort((a, b) => (a.id === selected ? 1 : b.id === selected ? -1 : 0));
  const words = (v: DrumStageVoice) => `${v.label}, pan ${formatDrum(R.pan, v.pan)}, level ${formatDrum(R.level, v.level)}, tune ${formatDrum(R.tune, v.tune ?? 0)}, decay ${formatDrum(R.decay, v.decay)}`;
  const set = (id: string, key: DrumStageKey, value: number) => onChange?.(id, key, value);

  const tokenKeys = (v: DrumStageVoice) => (e: KeyboardEvent<SVGElement>) => {
    const fine = e.shiftKey, k = e.key;
    let handled = true;
    if (k === 'ArrowLeft') set(v.id, 'pan', nudgeValue(R.pan, v.pan, -1, fine));
    else if (k === 'ArrowRight') set(v.id, 'pan', nudgeValue(R.pan, v.pan, 1, fine));
    else if (k === 'ArrowUp') set(v.id, 'level', nudgeValue(R.level, v.level, -1, fine));
    else if (k === 'ArrowDown') set(v.id, 'level', nudgeValue(R.level, v.level, 1, fine));
    else if (k === 't' || k === 'T') set(v.id, 'tune', clamp((v.tune ?? 0) + (k === 'T' ? -1 : 1), R.tune.min, R.tune.max));
    else if (k === 'd' || k === 'D') set(v.id, 'decay', nudgeValue(R.decay, v.decay, k === 'D' ? -1 : 1, true));
    else if (k === 'Enter') onOpen?.(v.id);
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  };

  return (
    <svg className="dv-stage" viewBox={`0 0 ${w} ${h}`} role="group" data-reduced={still || undefined}
      aria-label="Stereo stage: across is pan, toward the front is louder. Arrows move a voice, Shift for fine, T tune, D decay, Enter opens its controls">
      <rect x={px} y={py} width={w - 2 * px} height={h - 2 * py} rx={10} className="dv-floor" />
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={px} x2={w - px} y1={py + f * (h - 2 * py)} y2={py + f * (h - 2 * py)} className="dv-grid" />)}
      <line x1={w / 2} x2={w / 2} y1={py} y2={h - py} className="dv-grid" />
      <text x={px} y={py - 12} className="dv-axis">L</text>
      <text x={w - px} y={py - 12} className="dv-axis" textAnchor="end">R</text>
      <text x={w / 2} y={py - 12} className="dv-axis" textAnchor="middle">back, quiet</text>
      <text x={w / 2} y={h - 10} className="dv-axis" textAnchor="middle">front, loud</text>
      {order.map((v) => {
        const { x, y } = pos(v);
        const r = radius(v), ring = 1.2 + clamp(v.drive ?? 0, 0, 1) * 6, on = v.id === selected;
        const a = ((v.tune ?? 0) / 24) * (Math.PI / 2);
        const count = hits?.[v.id] ?? 0;
        const style = v.colour ? ({ '--dv-voice': v.colour } as CSSProperties) : undefined;
        return (
          <g key={v.id} className="dv-token" tabIndex={0} role="group" aria-label={words(v)} aria-roledescription="stage voice" style={style}
            data-on={on || undefined} data-lit={(!still && litSet.has(v.id)) || undefined}
            onFocus={() => { if (!on) onSelect?.(v.id); }} onKeyDown={tokenKeys(v)} onDoubleClick={() => onOpen?.(v.id)}
            {...dragProps((fx, fy) => {
              const d = drag.current;
              if (!d) return;
              if (d.mode === 'tune') set(v.id, 'tune', fromUnit(R.tune, 1 - fy));
              else if (d.mode === 'drive') set(v.id, 'drive', fromUnit(R.drive, 1 - fy));
              else if (d.mode === 'decay') { const c = pos(v); set(v.id, 'decay', fromUnit(R.decay, (Math.hypot(fx * w - c.x, fy * h - c.y) - 12) / 22)); }
              else { set(v.id, 'pan', fromUnit(R.pan, (fx * w - px) / (w - 2 * px))); set(v.id, 'level', fromUnit(R.level, (fy * h - py) / (h - 2 * py))); }
            }, (e) => {
              // Where the press lands picks the drag: Shift tunes, Alt drives, the rim sets decay, anywhere else moves.
              const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
              const c = pos(v);
              const dist = Math.hypot(((e.clientX - rect.left) / rect.width) * w - c.x, ((e.clientY - rect.top) / rect.height) * h - c.y);
              drag.current = { id: v.id, mode: e.shiftKey ? 'tune' : e.altKey ? 'drive' : dist > r - 3 && dist < r + 10 && dist > 14 ? 'decay' : 'move' };
              if (!on) onSelect?.(v.id);
            })}>
            <circle cx={x} cy={y} r={Math.max(16, r + 6)} className="dv-hit" />
            <circle cx={x} cy={y} r={r} className="dv-token-body" strokeWidth={ring} />
            {on ? <circle cx={x} cy={y} r={r + ring + 4} className="dv-token-focus" /> : null}
            <line x1={x} y1={y - r} x2={x + Math.sin(a) * 9} y2={y - r - Math.cos(a) * 9} className="dv-token-tick" />
            <text x={x} y={y + 4} textAnchor="middle" className="dv-token-name" style={{ fontSize: 10 + clamp(v.level, 0, 1) * 6 }}>{v.short ?? v.label}</text>
            {still && count > 0 ? <text x={x} y={y + r + 13} textAnchor="middle" className="dv-axis">{count}</text> : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------------------------------------------------------------------------------------------------------
   C. HitAnatomy
   --------------------------------------------------------------------------------------------------------------- */

export interface HitAnatomyProps {
  /** The voice's name, read in the label. */
  label: string;
  /** One hit, rendered by you (mono, -1..1), at its current values. Drawn at true loudness (0.5 fills half the height). */
  samples: ArrayLike<number>;
  sampleRate: number;
  /** The voice's values; a handle for `punch` and `extra` shows only when it is set. */
  values: DrumVoiceSound;
  /** The name of `extra`'s handle ("Click", "Snap"). Default "Extra". */
  extraLabel?: string;
  /** A handle moved. Without it the handles are read-only sliders. */
  onChange?: (key: DrumParamKey, value: number) => void;
  ranges?: DrumRanges;
  /** Slices the hit is drawn in. Default 220. */
  bins?: number;
  w?: number;
  h?: number;
}

/** One hit's anatomy: its real wave, the drive ceiling, a pitch strip (punch settling on tune), the tone band and the
 *  pan line, each with its handle. Tab reaches them in order: tune, punch, extra, tone, drive, decay, pan, level. */
export function HitAnatomy({ label, samples, sampleRate, values, extraLabel = 'Extra', onChange, ranges, bins = 220, w = 620, h = 340 }: HitAnatomyProps) {
  const shape = useMemo(() => hitEnvelope(samples, sampleRate, bins), [samples, sampleRate, bins]);
  const R = (k: DrumParamKey) => rangeOf(k, ranges);
  const top = 30, amp = (h - 112) / 2, mid = top + amp;
  const X = (sec: number) => 24 + (sec / shape.seconds) * (w - 48);
  const n = shape.min.length;
  const scale = amp / 0.5; // half scale is 0.5 of full: the drawing shows how loud the hit really is
  const up = Array.from({ length: n }, (_, i) => `${X((i / n) * shape.seconds).toFixed(1)},${(mid - Math.min(amp, shape.max[i]! * scale)).toFixed(1)}`);
  const down = Array.from({ length: n }, (_, k) => { const i = n - 1 - k; return `${X((i / n) * shape.seconds).toFixed(1)},${(mid - Math.max(-amp, shape.min[i]! * scale)).toFixed(1)}`; });
  const { decay: d, tune, drive, pan, level } = values;
  const tone = clamp(toUnit(R('tone'), values.tone), 0, 1);
  const punch = values.punch;
  const pitchBase = h - 78;
  const pitchY = (st: number) => pitchBase - ((st + 24) / 48) * 40;
  const punchY = pitchY(Math.min(24, tune + (punch ?? 0) * 24));
  const ceilY = mid - amp * (1 - clamp(drive, 0, 1) * 0.6);
  const lvY = mid - clamp(level, 0, 1) * amp;
  const set = (k: DrumParamKey) => (onChange ? (v: number) => onChange(k, v) : undefined);
  const at = (k: DrumParamKey, u: number) => fromUnit(R(k), u);
  return (
    <svg className="dv-anatomy" viewBox={`0 0 ${w} ${h}`} role="group"
      aria-label={`${label} hit, drawn from the voice itself. Each handle is a slider; arrows nudge it, Shift for fine.`}>
      <rect x={24} y={top} width={w - 48} height={2 * amp} rx={8} className="dv-floor" />
      <line x1={24} x2={w - 24} y1={mid} y2={mid} className="dv-grid" />
      <polygon points={[...up, ...down].join(' ')} className="dv-wave" />
      <line x1={24} x2={w - 24} y1={ceilY} y2={ceilY} className="dv-ceiling" />
      {/* pitch, in its own strip: starts at tune plus punch and settles on tune */}
      <path d={`M${X(0)},${punchY} Q${X(shape.seconds * 0.08)},${pitchY(tune)} ${X(shape.seconds)},${pitchY(tune)}`} className="dv-pitch" />
      <text x={X(shape.seconds) - 38} y={pitchY(tune) - 12} className="dv-axis" textAnchor="end">pitch {formatDrum(R('tune'), tune)}</text>
      <rect x={24 + tone * (w - 48 - 120)} y={h - 46} width={120} height={8} rx={4} className="dv-band" />
      <text x={24} y={h - 50} className="dv-axis">tone: dark to bright</text>
      <line x1={24} x2={w - 24} y1={h - 18} y2={h - 18} className="dv-grid" />
      <text x={24} y={h - 4} className="dv-axis">L</text>
      <text x={w - 24} y={h - 4} className="dv-axis" textAnchor="end">R · {shape.seconds.toFixed(2)} s shown</text>
      <text x={X(Math.min(d, shape.seconds)) + 14} y={mid - 14} className="dv-axis">decay {formatDrum(R('decay'), d)}</text>
      <text x={34} y={lvY - 14} className="dv-axis">level</text>
      <Handle name="Tune" range={R('tune')} value={tune} shape="cross" x={X(shape.seconds) - 14} y={pitchY(tune)} onChange={set('tune')}
        toValue={(_, fy) => at('tune', 1 - (fy * h - (pitchBase - 40)) / 40)} />
      {punch !== undefined ? (
        <Handle name="Punch" range={R('punch')} value={punch} shape="ring" x={X(0) + 14} y={punchY} onChange={set('punch')}
          toValue={(_, fy) => at('punch', (pitchY(tune) - fy * h) / 40)} />
      ) : null}
      {values.extra !== undefined ? (
        <Handle name={extraLabel} range={R('extra')} value={values.extra} shape="bar" x={X(0) + 52} y={mid - clamp(values.extra, 0, 1) * amp}
          onChange={set('extra')} toValue={(_, fy) => at('extra', (mid - fy * h) / amp)} />
      ) : null}
      <Handle name="Tone" range={R('tone')} value={values.tone} shape="pill" x={24 + tone * (w - 48 - 120) + 60} y={h - 42} onChange={set('tone')}
        toValue={(fx) => at('tone', (fx * w - 24 - 60) / (w - 48 - 120))} />
      <Handle name="Drive" range={R('drive')} value={drive} shape="triangle" x={w - 46} y={ceilY} onChange={set('drive')}
        toValue={(_, fy) => at('drive', (1 - (mid - fy * h) / amp) / 0.6)} />
      <Handle name="Decay" range={R('decay')} value={d} shape="diamond" x={X(Math.min(d, shape.seconds))} y={mid} onChange={set('decay')}
        toValue={(fx) => at('decay', toUnit(R('decay'), Math.max(R('decay').min, ((fx * w - 24) / (w - 48)) * shape.seconds)))} />
      <Handle name="Pan" range={R('pan')} value={pan} shape="circle" x={24 + clamp(toUnit(R('pan'), pan), 0, 1) * (w - 48)} y={h - 18} onChange={set('pan')}
        toValue={(fx) => at('pan', (fx * w - 24) / (w - 48))} />
      <Handle name="Level" range={R('level')} value={level} shape="square" x={40} y={lvY} onChange={set('level')}
        toValue={(_, fy) => at('level', (mid - fy * h) / amp)} />
    </svg>
  );
}

/* ---------------------------------------------------------------------------------------------------------------
   D. WeightRuler
   --------------------------------------------------------------------------------------------------------------- */

export interface WeightRulerProps {
  /** One row per step: how much is happening there (any scale; the heaviest fills the row) and its most ratchets.
   *  stepWeights() makes these from a pattern's lanes. */
  steps: readonly { weight: number; ratchet?: number }[];
  /** 0.5 (straight) to 0.75 (the hardest shuffle). */
  swing: number;
  /** Row height, to sit beside a step grid's rows. Default 32. */
  rowH?: number;
  /** Space above the first row (a grid's header). Default 0. */
  headH?: number;
  w?: number;
}

/** Swing and weight, one row per step: a tick for the onset (late ones pushed down by swing), a bar for the weight,
 *  split ticks for ratchets. A picture: its label says the swing and the heaviest steps. */
export function WeightRuler({ steps, swing, rowH = 32, headH = 0, w = 120 }: WeightRulerProps) {
  const max = Math.max(1, ...steps.map((r) => r.weight));
  const heavy = heaviestSteps(steps);
  const push = (i: number) => swingShare(i, swing) * rowH;
  const H = headH + rowH * steps.length;
  return (
    <svg className="dv-ruler" width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img"
      aria-label={`Swing ${Math.round(swing * 100)} percent plays every second step ${Math.round(swingShare(1, swing) * 100)} percent of a step late.${heavy.length ? ` Heaviest steps: ${heavy.join(' and ')}.` : ''}`}>
      {steps.map((r, i) => {
        const y0 = headH + i * rowH;
        const bar = Math.max(0, (r.weight / max) * (w - 44));
        const ratchet = Math.max(1, Math.round(r.ratchet ?? 1));
        const ty = y0 + rowH / 2 + push(i) - rowH * 0.25;
        return (
          <g key={i}>
            <line x1={4} x2={14} y1={ty} y2={ty} className={i % 2 ? 'dv-late' : 'dv-on-time'} />
            <rect x={22} y={y0 + 7} width={bar} height={Math.max(0, rowH - 14)} rx={3} className="dv-weight" />
            {Array.from({ length: ratchet - 1 }, (_, j) => {
              const sx = 22 + ((j + 1) / ratchet) * Math.max(bar, 8);
              return <line key={j} x1={sx} x2={sx} y1={y0 + 4} y2={y0 + rowH - 4} className="dv-split" />;
            })}
          </g>
        );
      })}
    </svg>
  );
}
