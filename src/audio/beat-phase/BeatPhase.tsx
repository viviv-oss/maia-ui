// BeatPhase is new in maia-ui (not in merope), on the --accent, --live and --hairline tokens of merope
// src/styles/tokens.css @ snapshot/flow-engine (df1621e). Made 14 Dec 2026 for ozo dj's tempo sync.
//
// BeatPhase: a deck's tempo and where its beats are, at a glance. The BPM, one cell per beat of the bar (the one sounding
// lit, the downbeat marked), and a small centre-zero needle: how far its beats fall behind (right) or ahead (left) of the
// deck it is synced to. Optional "Master" tag. Nothing moves by itself: the app passes a new phase each frame, so under
// Reduce Motion it simply passes fewer. It never speaks on its own; its words are in its name, for whoever asks.

export interface BeatPhaseProps {
  /** What it measures, e.g. "Deck A beat". */
  label: string;
  /** How far through the bar, 0 to 1; null when there is no beat grid. */
  phase: number | null;
  /** Beats a bar. Default 4. */
  beats?: number;
  /** How far behind the other deck, in beats (−0.5 to 0.5; + is behind). Null hides the needle. */
  offset?: number | null;
  bpm?: number | null;
  /** This is the deck the other follows. */
  master?: boolean;
  /** A short extra line: "Finding the tempo", "Tempo unsure". */
  note?: string;
  className?: string;
}

/** The BPM in words: "128.4 BPM", or "No tempo". */
export const bpmLabel = (bpm: number | null | undefined): string => (bpm && bpm > 0 ? `${Math.round(bpm * 10) / 10} BPM` : 'No tempo');

/** The needle in words: "In time", "12% of a beat behind", "5% of a beat ahead". Within 2% counts as in time. */
export function beatOffsetLabel(offset: number | null | undefined): string {
  if (offset === null || offset === undefined || !Number.isFinite(offset)) return 'Not compared';
  const pct = Math.round(Math.min(0.5, Math.abs(offset)) * 100);
  return pct <= 2 ? 'In time' : `${pct}% of a beat ${offset > 0 ? 'behind' : 'ahead'}`;
}

/** Which beat of the bar is sounding, from 0; null without a phase. */
export const beatOf = (phase: number | null, beats = 4): number | null =>
  phase === null || !Number.isFinite(phase) ? null : Math.min(beats - 1, Math.floor((((phase % 1) + 1) % 1) * beats));

export function BeatPhase({ label, phase, beats = 4, offset = null, bpm = null, master = false, note, className }: BeatPhaseProps) {
  const n = Math.max(1, Math.round(beats)), on = beatOf(phase, n), has = offset !== null && offset !== undefined && Number.isFinite(offset);
  const lean = has ? Math.max(-0.5, Math.min(0.5, offset)) : 0;
  const words = [bpmLabel(bpm), master ? 'master' : '', on === null ? '' : `beat ${on + 1} of ${n}`, has ? beatOffsetLabel(offset) : '', note ?? ''].filter(Boolean).join(', ');
  const cls = ['beat-phase', master ? 'is-master' : '', has && Math.abs(lean) > 0.02 ? 'is-off' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <div className={cls} role="img" aria-label={`${label}: ${words}`} title={words}>
      <span className="beat-phase-bpm">{bpmLabel(bpm)}</span>
      {master ? <span className="beat-phase-master">Master</span> : null}
      <span className="beat-phase-beats">
        {Array.from({ length: n }, (_, i) => <i key={i} className={[i === 0 ? 'is-down' : '', i === on ? 'is-on' : ''].filter(Boolean).join(' ')} />)}
      </span>
      <span className={`beat-phase-offset${has ? '' : ' is-empty'}`}>{has ? <i style={{ left: `${50 + lean * 100}%` }} /> : null}</span>
      {note ? <span className="beat-phase-note">{note}</span> : null}
    </div>
  );
}
