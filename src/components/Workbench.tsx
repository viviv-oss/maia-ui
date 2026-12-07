// Workbench and ReadoutStrip are new in maia-ui (not in merope), on the glass, hairline and meter tokens of
// merope src/styles/base.css @ snapshot/flow-engine (df1621e).
// Workbench and ReadoutStrip (built here for starfield's Streams page, for any page that watches one big thing).
// Workbench: a hero (a preview, a scope, a canvas) beside an inspector column. It reads its own width (a container
// query), so it stacks the inspector under the hero when it is narrow, whether that is a phone or a half-width card.
// ReadoutStrip: a dense row of live figures (fps, CPU, bitrate) with an optional thin meter and a tone each, the
// health line under a hero. Tones always come with words in the value or note, never colour alone.
import type { CSSProperties, ReactNode } from 'react';
import { Meter } from './Extras';

export interface WorkbenchProps {
  /** Names the region for screen readers ("ozo-d"). */
  label: string;
  /** The hero: what the page is about (a 16:9 preview, a scope). Takes the remaining width. */
  stage: ReactNode;
  /** Under the hero, in its column (a ReadoutStrip, a log). */
  below?: ReactNode;
  /** The side column: controls for what the hero shows. */
  inspector: ReactNode;
  /** The inspector's width when side by side, in px. Default 360. */
  inspectorWidth?: number;
  /** Under this width of the workbench itself (px) the inspector goes under the hero. Default 760. Only the preset
   *  breakpoints 640, 760 and 900 exist in the CSS. */
  stackBelow?: 640 | 760 | 900;
  className?: string;
}

export function Workbench({ label, stage, below, inspector, inspectorWidth = 360, stackBelow = 760, className }: WorkbenchProps) {
  const style = { '--workbench-side': `${inspectorWidth}px` } as CSSProperties;
  return (
    <section className={className ? `workbench ${className}` : 'workbench'} aria-label={label} data-stack={stackBelow} style={style}>
      <div className="workbench-grid">
        <div className="workbench-main">
          <div className="workbench-stage">{stage}</div>
          {below}
        </div>
        <div className="workbench-inspector">{inspector}</div>
      </div>
    </section>
  );
}

export type ReadoutTone = 'ok' | 'live' | 'warn' | 'error' | 'neutral';

export interface ReadoutProps {
  /** Short, sentence case ("Bitrate"). */
  label: string;
  /** The figure, already formatted ("6.0 Mb/s"). */
  value: ReactNode;
  /** A thin meter under the figure, 0..1. */
  meter?: number;
  /** Words for the meter (screen readers): "Bitrate: 6.0 of 6 Mb/s". Defaults to the label. */
  meterLabel?: string;
  /** Colours the figure; say the same thing in `value` or `note`. */
  tone?: ReadoutTone;
  /** A second, quieter line ("of 6 Mb/s", "silent 12 s"). */
  note?: ReactNode;
  /** Take two columns (a meter worth reading). */
  wide?: boolean;
  /** Full text on hover, for a figure that is cut short. */
  title?: string;
}

export function Readout({ label, value, meter, meterLabel, tone = 'neutral', note, wide = false, title }: ReadoutProps) {
  return (
    <div className="readout" data-tone={tone} data-wide={wide || undefined} title={title}>
      <span className="readout-label">{label}</span>
      <span className="readout-value">{value}</span>
      {meter !== undefined ? <Meter value={meter} label={meterLabel ?? label} /> : null}
      {note ? <span className="readout-note">{note}</span> : null}
    </div>
  );
}

/** A row of Readouts that wraps into as many columns as fit (about 110 px each, wide ones twice that). */
export function ReadoutStrip({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className ? `readout-strip ${className}` : 'readout-strip'} role="group" aria-label={label}>
      {children}
    </div>
  );
}
