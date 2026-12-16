// maia-ui HarmonicsEditor: two drawable harmonic spectra on BarDraw, not in merope (style of merope @
// snapshot/flow-engine (df1621e)); ported 15 Dec 2026 from ozo modules/synths/additive/SpectrumEditor.tsx and
// additive.css @ ozo 02061b9. The side being edited is drawn; the other side is a faint ghost behind it.
import { BarDraw } from '../../components/Bars';
import { PillButton } from '../../components/Buttons';
import { Segmented } from '../../components/Controls';

export type HarmonicsSide = 'a' | 'b';

export interface HarmonicsEditorProps {
  /** Spectrum A: one amplitude per partial, 0..1 (index 0 is the fundamental). */
  a: readonly number[];
  /** Spectrum B, the same length as A. */
  b: readonly number[];
  /** Which spectrum is being drawn. The other one shows as the ghost. */
  side: HarmonicsSide;
  /** Called when the A/B switch is pressed. Without it the switch is hidden. */
  onSideChange?: (side: HarmonicsSide) => void;
  /** Called with the edited side and its whole new set, while drawing, keying or pressing a shape. Without it the
   *  bars are read-only and the shape buttons are hidden. */
  onChange?: (side: HarmonicsSide, values: number[]) => void;
  /** Called once when a stroke or key press ends (for undo or saving). */
  onCommit?: (side: HarmonicsSide, values: number[]) => void;
  /** How many partials sound. Bars from here on are dimmed (still editable). */
  count?: number;
  /** The first partial index (0-based) that would pass Nyquist on the top note; see `firstPastNyquist`. When it falls
   *  inside the partials that sound, the label says so. */
  nyquistFrom?: number;
  /** How far the sound sits toward B, 0..1, said in the hint line. Leave out to say nothing about it. */
  morph?: number;
  /** Show the Sine, Saw, Square and Triangle buttons. Default true. */
  shapes?: boolean;
  /** Height of the bars in px. Default 150. */
  height?: number;
}

/** A harmonic series of `n` partials from an amplitude rule for partial k (1-based). */
const series = (n: number, f: (k: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i + 1));

/** The four classic shapes as partial amplitudes (their sine-series magnitudes, loudest partial 1). */
export const HARMONIC_SHAPES = {
  Sine: (n: number) => series(n, (k) => (k === 1 ? 1 : 0)),
  Saw: (n: number) => series(n, (k) => 1 / k),
  Square: (n: number) => series(n, (k) => (k % 2 ? 1 / k : 0)),
  Triangle: (n: number) => series(n, (k) => (k % 2 ? 1 / (k * k) : 0)),
} as const;

/** The first partial index (0-based) at or above Nyquist when the fundamental is `topHz`: partial k sits at k × topHz,
 *  so this is ceil(sampleRate / 2 / topHz) - 1. Pass the result as `nyquistFrom`. */
export function firstPastNyquist(topHz: number, sampleRate: number): number {
  if (!(topHz > 0) || !(sampleRate > 0)) return Infinity;
  return Math.max(0, Math.ceil(sampleRate / 2 / topHz) - 1);
}

/** The spoken and shown label: "Spectrum A", plus a Nyquist note when a sounding partial would pass it. */
export function harmonicsLabel(side: HarmonicsSide, length: number, count?: number, nyquistFrom?: number): string {
  const base = `Spectrum ${side.toUpperCase()}`;
  const sounding = Math.min(length, count ?? length);
  if (nyquistFrom === undefined || !(nyquistFrom < sounding)) return base;
  return `${base} · partials ${nyquistFrom + 1} and up pass Nyquist on the top note`;
}

/** Two drawable harmonic spectra, A and B: BarDraw for the side being edited, the other side as dashed ghost bars,
 *  bars past `count` dimmed. Nothing moves on its own, so there is no motion to reduce; BarDraw does the keyboard
 *  (one tab stop, arrows) and gives every bar its own name ("Partial 3"). */
export function HarmonicsEditor({ a, b, side, onSideChange, onChange, onCommit, count, nyquistFrom, morph, shapes = true, height = 150 }: HarmonicsEditorProps) {
  const values = side === 'a' ? a : b;
  const ghost = side === 'a' ? b : a;
  const label = harmonicsLabel(side, values.length, count, nyquistFrom);
  const warn = label.includes('Nyquist');
  return (
    <div className="harmonics-editor">
      <div className="harmonics-editor-bar">
        {onSideChange ? (
          <Segmented label="Draw spectrum" value={side} onChange={onSideChange}
            options={[{ value: 'a', label: 'Spectrum A' }, { value: 'b', label: 'Spectrum B' }]} />
        ) : null}
        {shapes && onChange ? Object.entries(HARMONIC_SHAPES).map(([name, f]) => (
          <PillButton key={name} size="sm" onClick={() => { const v = f(values.length); onChange(side, v); onCommit?.(side, v); }}>{name}</PillButton>
        )) : null}
        <span className="harmonics-editor-hint">
          {morph !== undefined ? `Morph ${Math.round(morph * 100)}% toward B. ` : ''}Draw with the pointer; the dashed bars are the other spectrum.
        </span>
        {warn ? <span className="harmonics-editor-nyquist">{label.slice(label.indexOf('·') + 2)}.</span> : null}
      </div>
      <BarDraw label={label} values={values} ghost={ghost} dimFrom={count} barLabel={(i) => `Partial ${i + 1}`} height={height}
        onChange={onChange ? (v) => onChange(side, v) : undefined}
        onCommit={onCommit ? (v) => onCommit(side, v) : undefined} />
    </div>
  );
}
