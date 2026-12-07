// ChordReadout and KeyConfidence are new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// ChordReadout is new in maia-ui: the name of what is being played, big and clear ("Dm", "C/E", "B♭m7♭5"), the notes
// under it, a small line on what it is ("minor triad", "perfect fifth"), other likely names, and whether it fits a key.
// KeyConfidence is its small partner: a key name with a three-step meter of how sure the guess is. The app does the
// music theory; these only show it. Brand-neutral: colours are --cr-* variables.
import type { CSSProperties } from 'react';

/** Sharps and flats as music signs: "Bbm7b5" → "B♭m7♭5", "F#" → "F♯", "C#5" → "C♯5". Words stay as they are. */
export function musicText(s: string): string {
  return s
    .replace(/([A-G])b/g, '$1♭')
    .replace(/([A-G])#/g, '$1♯')
    .replace(/b(\d)/g, '♭$1')
    .replace(/#(\d)/g, '♯$1');
}

export type ChordFit = 'in' | 'partly' | 'out';
const FIT_WORDS: Record<ChordFit, string> = { in: 'in key', partly: 'partly outside', out: 'outside the key' };

export interface ChordReadoutProps {
  /** The name: a chord symbol, a note, or an interval's two notes. Empty shows `empty`. Sharps and flats become ♯ and ♭. */
  chord: string;
  /** The notes, lowest first ("D", "F", "A"). */
  notes?: readonly string[];
  /** A short line on what it is: "minor triad", "first inversion", "perfect fifth". */
  detail?: string;
  /** Other likely names, small print. */
  also?: readonly string[];
  /** How it sits in the key, when there is one. */
  fit?: ChordFit | null;
  /** Words for `fit` (default: "in key", "partly outside", "outside the key"). */
  fitLabel?: string;
  /** Shown when nothing is held. Default "Play something". */
  empty?: string;
  /** 'lg' (default) for a pop or panel; 'md' for a strip. */
  size?: 'md' | 'lg';
  className?: string;
  style?: CSSProperties;
}

/** What a screen reader hears: "Dm, D F A, minor triad, in key". */
export function chordSpoken(p: Pick<ChordReadoutProps, 'chord' | 'notes' | 'detail' | 'fit' | 'fitLabel' | 'empty'>): string {
  if (!p.chord) return p.empty ?? 'Nothing held';
  return [musicText(p.chord), p.notes?.length ? musicText(p.notes.join(' ')) : '', p.detail ?? '', p.fit ? p.fitLabel ?? FIT_WORDS[p.fit] : '']
    .filter(Boolean).join(', ');
}

export function ChordReadout({ chord, notes, detail, also, fit, fitLabel, empty = 'Play something', size = 'lg', className, style }: ChordReadoutProps) {
  const has = !!chord;
  return (
    <div className={`chord-readout cr-${size}${className ? ` ${className}` : ''}`} style={style} data-empty={has ? undefined : ''}
      role="status" aria-live="polite" aria-atomic="true" aria-label={chordSpoken({ chord, notes, detail, fit, fitLabel, empty })}>
      <span className="cr-name" aria-hidden="true">{has ? musicText(chord) : empty}</span>
      {has && (notes?.length || detail || fit) ? (
        <span className="cr-line" aria-hidden="true">
          {notes?.length ? <span className="cr-notes">{notes.map((n, i) => <span key={i}>{musicText(n)}</span>)}</span> : null}
          {detail ? <span className="cr-detail">{detail}</span> : null}
          {fit ? <span className="cr-fit" data-fit={fit}>{fitLabel ?? FIT_WORDS[fit]}</span> : null}
        </span>
      ) : null}
      {has && also?.length ? <small className="cr-also" aria-hidden="true">or {also.map(musicText).join(', ')}</small> : null}
    </div>
  );
}

/** Three steps from a 0..1 confidence: 1 (a guess), 2 (likely), 3 (clear). */
export const confidenceStep = (c: number): 0 | 1 | 2 | 3 => (!(c > 0) ? 0 : c < 0.34 ? 1 : c < 0.67 ? 2 : 3);
const STEP_WORDS = ['no guess yet', 'a guess', 'likely', 'clear'] as const;

export interface KeyConfidenceProps {
  /** "D minor"; empty while there is no guess. */
  name: string;
  /** 0..1. */
  confidence: number;
  /** Small label before the name ("You're in"). */
  label?: string;
  /** Words per step, overriding "a guess", "likely", "clear". */
  words?: readonly [string, string, string];
  className?: string;
}

export function KeyConfidence({ name, confidence, label, words, className }: KeyConfidenceProps) {
  const step = name ? confidenceStep(confidence) : 0;
  const word = step === 0 ? STEP_WORDS[0] : words?.[step - 1] ?? STEP_WORDS[step];
  return (
    <div className={`key-confidence${className ? ` ${className}` : ''}`} data-step={step}
      role="status" aria-live="polite" aria-label={`${label ? `${label} ` : ''}${name ? musicText(name) : 'no key yet'}, ${word}`}>
      {label ? <span className="kc-label" aria-hidden="true">{label}</span> : null}
      <b className="kc-name" aria-hidden="true">{name ? musicText(name) : '—'}</b>
      <span className="kc-meter" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} data-on={step >= i ? '' : undefined} />)}</span>
      <small className="kc-word" aria-hidden="true">{word}</small>
    </div>
  );
}
