// ScaleKeys is new in maia-ui (not in merope), on the field, hairline and accent tokens of merope @ snapshot/flow-engine (df1621e). A small playable keyboard that marks a scale on its keys. Each key is a button with
// its name and marks read out ("A3, in scale, tonic, held"). Played with mouse, touch (drag across keys to glide) or,
// once a key has focus, Enter or Space. Lights the keys the app says are held (MIDI or computer keys, owned by the
// app), tints the scale, rings the tonic and dots the tones of a chord. Brand-neutral: colours are --sk-* variables.
import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

export interface ScaleKey {
  pitch: number;
  /** Pitch class 0..11 (C = 0). */
  pc: number;
  black: boolean;
  /** Left edge and width in white-key units. */
  x: number;
  w: number;
}

const BLACK = new Set([1, 3, 6, 8, 10]);
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const pcOf = (pitch: number): number => ((pitch % 12) + 12) % 12;
/** MIDI 60 is C4. */
export const keyName = (pitch: number): string => `${NAMES[pcOf(pitch)]}${Math.floor(pitch / 12) - 1}`;

/** The keys from `low` to `high` (MIDI), black keys sitting over the gap between their white neighbours. */
export function scaleKeyLayout(low: number, high: number): ScaleKey[] {
  const out: ScaleKey[] = [];
  let whites = 0;
  for (let p = low; p <= high; p++) {
    const pc = pcOf(p), black = BLACK.has(pc);
    if (black) out.push({ pitch: p, pc, black, x: whites - 0.3, w: 0.6 });
    else { out.push({ pitch: p, pc, black, x: whites, w: 1 }); whites++; }
  }
  return out;
}
export const whiteCount = (keys: readonly ScaleKey[]): number => keys.filter((k) => !k.black).length;

export interface KeyMarks { held: boolean; inScale: boolean; tonic: boolean; chord: boolean }

/** What a screen reader hears for a key. */
export function keyLabel(pitch: number, m: KeyMarks): string {
  return [keyName(pitch), m.tonic ? 'tonic' : m.inScale ? 'in scale' : '', m.chord ? 'chord tone' : '', m.held ? 'held' : ''].filter(Boolean).join(', ');
}

export interface ScaleKeysProps {
  /** Lowest and highest MIDI notes shown. */
  low: number;
  high: number;
  /** Notes sounding now (MIDI numbers). */
  held: ReadonlySet<number>;
  /** Pitch classes of the scale (0..11); empty shows no scale. */
  scale?: readonly number[];
  tonic?: number | null;
  /** Pitch classes of a chord to dot (the chord in focus). */
  chord?: readonly number[];
  onDown?: (note: number, velocity: number) => void;
  onUp?: (note: number) => void;
  /** Group label for screen readers. */
  label?: string;
  /** 'c': name every C (default); 'scale': name every scale note; 'none'. */
  names?: 'c' | 'scale' | 'none';
  /** Dim keys outside the scale more strongly (still playable). */
  dimOutside?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ScaleKeys({ low, high, held, scale = [], tonic = null, chord = [], onDown, onUp, label = 'Keyboard', names = 'c', dimOutside, className, style }: ScaleKeysProps) {
  const keys = scaleKeyLayout(low, high);
  const whites = whiteCount(keys);
  const inScale = new Set(scale), inChord = new Set(chord);
  const pointers = useRef(new Map<number, number>());
  const typed = useRef(new Set<number>());
  const noteAt = (e: PointerEvent): number | null => {
    const el = typeof document !== 'undefined' ? (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null) : null;
    const n = el?.closest<HTMLElement>('[data-note]')?.dataset.note;
    return n === undefined ? null : Number(n);
  };
  const down = (e: PointerEvent) => {
    const n = noteAt(e);
    if (n === null) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, n);
    onDown?.(n, e.pressure > 0 && e.pointerType === 'pen' ? e.pressure : 0.8);
  };
  const move = (e: PointerEvent) => {
    const was = pointers.current.get(e.pointerId);
    if (was === undefined) return;
    const n = noteAt(e);
    if (n === null || n === was) return;
    onUp?.(was);
    pointers.current.set(e.pointerId, n);
    onDown?.(n, 0.8);
  };
  const up = (e: PointerEvent) => {
    const was = pointers.current.get(e.pointerId);
    if (was === undefined) return;
    pointers.current.delete(e.pointerId);
    onUp?.(was);
  };
  const keyDown = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); typed.current.add(n); onDown?.(n, 0.8); }
  };
  const keyUp = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (typed.current.delete(n)) onUp?.(n); }
  };
  const showName = (k: ScaleKey) => names === 'scale' ? inScale.has(k.pc) && !k.black : names === 'c' ? k.pc === 0 : false;
  return (
    <div className={['scale-keys', 'play-surface', className].filter(Boolean).join(' ')} style={style}>
      <div className="sk-bed" role="group" aria-label={label} data-dim-outside={dimOutside || undefined}
        style={{ '--sk-whites': whites } as CSSProperties}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {keys.map((k) => {
          const m: KeyMarks = { held: held.has(k.pitch), inScale: inScale.has(k.pc), tonic: tonic === k.pc, chord: inChord.has(k.pc) };
          return (
            <button key={k.pitch} type="button" tabIndex={k.pc === 0 || k.pitch === low ? 0 : -1} data-note={k.pitch}
              className={k.black ? 'sk-key sk-black' : 'sk-key sk-white'}
              data-held={m.held || undefined} data-scale={m.inScale || undefined} data-tonic={m.tonic || undefined} data-chord={m.chord || undefined}
              style={{ left: `${(k.x / whites) * 100}%`, width: `${(k.w / whites) * 100}%` }}
              aria-label={keyLabel(k.pitch, m)} aria-pressed={m.held}
              onKeyDown={(e) => keyDown(e, k.pitch)} onKeyUp={(e) => keyUp(e, k.pitch)}
              onBlur={() => { if (typed.current.delete(k.pitch)) onUp?.(k.pitch); }}>
              {m.chord && <span className="sk-dot" aria-hidden="true" />}
              {showName(k) && <span className="sk-name" aria-hidden="true">{keyName(k.pitch)}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
