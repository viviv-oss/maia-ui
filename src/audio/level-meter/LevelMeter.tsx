// maia-ui LevelMeter: an audio level in dBFS, built here (not in Merope) in its style; split out of Extras.tsx (15 Dec 2026, docs/PARADIGM.md).
// Style source merope src/styles/player.css @ snapshot/flow-engine (df1621e).


/** Linear amplitude (0..1, 1 = full scale) to dBFS, held at `floor` for silence. */
export function levelDb(linear: number, floor = -60): number {
  if (!(linear > 0)) return floor;
  return Math.max(floor, Math.min(0, 20 * Math.log10(linear)));
}

/** Where a dBFS value sits on a meter from `floor` (0) to 0 dBFS (1). */
export const levelPosition = (db: number, floor = -60): number => Math.min(1, Math.max(0, (db - floor) / -floor));

export interface LevelMeterProps {
  label: string;
  /** Linear RMS level 0..1 (what the bar shows). */
  level: number;
  /** Linear peak 0..1, drawn as a tick and named to screen readers. */
  peak?: number;
  /** The quietest dBFS the meter shows. Default -60. */
  floor?: number;
  /** dBFS from which the bar and the peak turn warm. Default -3. */
  hot?: number;
  /** Show the dB readout beside the bar. Default true. */
  showValue?: boolean;
}

/** An audio level meter in dBFS: an RMS bar, an optional peak tick and a readout. Read-only, role meter. */
export function LevelMeter({ label, level, peak, floor = -60, hot = -3, showValue = true }: LevelMeterProps) {
  const db = levelDb(level, floor);
  const pk = peak === undefined ? null : levelDb(peak, floor);
  const silent = db <= floor;
  const fmt = (v: number) => (v <= floor ? 'silent' : `${Math.round(v)} dB`);
  const text = pk === null ? fmt(db) : `${fmt(db)}, peak ${fmt(pk)}`;
  return (
    <div className="level-meter" data-hot={(pk ?? db) >= hot ? '' : undefined}>
      <div className="level-meter-track" role="meter" aria-label={label} aria-valuemin={floor} aria-valuemax={0}
        aria-valuenow={Math.round(db)} aria-valuetext={text}>
        <span className="level-meter-fill" style={{ transform: `scaleX(${levelPosition(db, floor)})` }} />
        {pk !== null && pk > floor ? <span className="level-meter-peak" style={{ left: `${levelPosition(pk, floor) * 100}%` }} /> : null}
      </div>
      {showValue ? <span className="level-meter-value" aria-hidden="true">{silent ? '−∞' : Math.round(db)}</span> : null}
    </div>
  );
}
