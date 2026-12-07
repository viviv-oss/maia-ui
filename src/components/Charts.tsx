// Charts are new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Charts (new in maia-ui, 7 Dec 2026, made for an analytics dashboard): small, quiet data figures for dark pages.
// StatTile (a label, a figure, an optional change and trend), Sparkline (a 12-ish point trend line), TimeSeries (one
// series over time with a crosshair, a tooltip, keyboard stepping and a table view), RankedBars (a top-N list with a
// bar per row) and ShareBar (one whole split into parts, with a legend). Colours are the --chart-* tokens in
// charts.css (validated as a set for CVD and contrast on the dark surface); text always wears the ink tokens, never a
// series colour. No motion beyond a short colour change, off under Reduce Motion.
import { useId, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

/* Pure helpers ------------------------------------------------------------------------------------------------------ */

/** 1,284 / 12.9K / 4.2M / 1.1B: full under 10,000, compact above. */
export function compactNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a < 10_000) return s + Math.round(a).toLocaleString('en-US');
  const units: [number, string][] = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [v, u] of units) if (a >= v) { const x = a / v; return `${s}${x >= 100 ? Math.round(x) : x.toFixed(1).replace(/\.0$/, '')}${u}`; }
  return s + String(Math.round(a));
}

/** Bytes in plain units: 980 B, 12.4 MB, 3.1 GB. */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let i = 0, x = n;
  while (x >= 1000 && i < u.length - 1) { x /= 1000; i++; }
  return `${i === 0 ? Math.round(x) : x >= 100 ? Math.round(x) : x.toFixed(1).replace(/\.0$/, '')} ${u[i]}`;
}

/** Clean axis ticks from 0 to at least `max`: 0, step, 2 step... with step 1, 2 or 5 times a power of ten. */
export function niceTicks(max: number, count = 3): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / Math.max(1, count);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
  const out: number[] = [];
  for (let v = 0; v < max + step * 0.999; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** Share of each part in a whole, 0..1, zero when the whole is empty. */
export const shares = (values: readonly number[]) => {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0);
  return values.map((v) => (total > 0 ? Math.max(0, v) / total : 0));
};

const pctText = (x: number) => (x > 0 && x < 0.01 ? '<1%' : `${Math.round(x * 100)}%`);

/* StatTile ---------------------------------------------------------------------------------------------------------- */

export interface StatTileProps {
  /** Sentence case, no trailing colon ("Visits"). */
  label: string;
  /** The figure, already formatted ("12.9K"), or a number (compacted). */
  value: ReactNode;
  /** A signed change against a named period, already worded ("+12% vs last week"). */
  delta?: string;
  /** Whether the change is good (true), bad (false) or neither (undefined); the words still say it. */
  deltaGood?: boolean;
  /** A small trend under the figure. */
  trend?: readonly number[];
  /** One line under the figure ("p75 · 82% good"). */
  note?: ReactNode;
  /** A status for the figure (a Core Web Vital): good, warning or critical, always with its word in `note`. */
  status?: 'good' | 'warning' | 'serious' | 'critical';
}

export function StatTile({ label, value, delta, deltaGood, trend, note, status }: StatTileProps) {
  return (
    <div className="stat-tile" data-status={status}>
      <span className="stat-tile-label">{status && <span className="stat-tile-dot" aria-hidden="true" />}{label}</span>
      <span className="stat-tile-value">{typeof value === 'number' ? compactNumber(value) : value}</span>
      {delta && <span className="stat-tile-delta" data-good={deltaGood === undefined ? undefined : String(deltaGood)}>{delta}</span>}
      {note && <span className="stat-tile-note">{note}</span>}
      {trend && trend.length > 1 && <Sparkline label={`${label} trend`} values={trend} width={120} height={24} />}
    </div>
  );
}

/* Sparkline --------------------------------------------------------------------------------------------------------- */

export interface SparklineProps {
  /** Names the trend for a screen reader; the first, last and highest values are added. */
  label: string;
  values: readonly number[];
  width?: number;
  height?: number;
  /** Formats the spoken values. Default compactNumber. */
  format?: (n: number) => string;
}

/** The points of a line through `values` in a width × height box (top 2 px and bottom 2 px kept free). */
export function sparkPoints(values: readonly number[], width: number, height: number): [number, number][] {
  const n = values.length;
  if (!n) return [];
  const max = Math.max(...values, 0), pad = 2, h = height - pad * 2;
  return values.map((v, i) => [n === 1 ? width / 2 : (i / (n - 1)) * width, pad + h - (max > 0 ? (Math.max(0, v) / max) * h : 0)]);
}

export function Sparkline({ label, values, width = 96, height = 28, format = compactNumber }: SparklineProps) {
  const pts = sparkPoints(values, width - 4, height);
  if (!pts.length) return <span className="sparkline-empty chart-faint">—</span>;
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + 2).toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1]!;
  const spoken = `${label}: from ${format(values[0]!)} to ${format(values[values.length - 1]!)}, highest ${format(Math.max(...values))}`;
  return (
    <svg className="sparkline" role="img" aria-label={spoken} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <path d={d} className="sparkline-line" />
      <circle cx={last[0] + 2} cy={last[1]} r={2.5} className="sparkline-end" />
    </svg>
  );
}

/* TimeSeries -------------------------------------------------------------------------------------------------------- */

export interface SeriesPoint {
  /** The x label shown on the axis and in the tooltip ("7 Dec", "14:00"). */
  label: string;
  value: number;
}

export interface TimeSeriesProps {
  /** Names the chart (the title says what is plotted; one series needs no legend). */
  label: string;
  points: readonly SeriesPoint[];
  /** Formats values (axis, tooltip, table). Default compactNumber. */
  format?: (n: number) => string;
  /** The unit after a value in the tooltip ("visits"). */
  unit?: string;
  /** Plot height in px. Default 140. */
  height?: number;
  /** Shown instead of the plot when there are no points. */
  empty?: ReactNode;
}

/** Index of the point nearest a pointer at fraction `f` (0..1) across a series of `n` points. */
export const nearestIndex = (f: number, n: number) => (n <= 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))));

export function TimeSeries({ label, points, format = compactNumber, unit, height = 140, empty = 'No data in this range.' }: TimeSeriesProps) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const tid = useId();
  const n = points.length;
  if (!n) return <div className="time-series-empty chart-faint">{empty}</div>;
  const max = Math.max(...points.map((p) => p.value), 0);
  const ticks = niceTicks(max, 3), top = ticks[ticks.length - 1]!;
  const W = 1000, H = 100;
  const xy = points.map((p, i): [number, number] => [n === 1 ? W / 2 : (i / (n - 1)) * W, H - (top > 0 ? (p.value / top) * H : 0)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(2)}`).join(' ');
  const area = `${line} L${xy[n - 1]![0].toFixed(1)} ${H} L${xy[0]![0].toFixed(1)} ${H} Z`;
  const at = hover ?? null;
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(nearestIndex((e.clientX - r.left) / Math.max(1, r.width), n));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = at ?? n - 1;
    const to = e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowRight' ? i + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(n - 1, to)));
  };
  const xLabels = n <= 2 ? points.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];
  const pctX = (i: number) => `${(xy[i]![0] / W) * 100}%`;
  const pctY = (v: number) => `${100 - (top > 0 ? (v / top) * 100 : 0)}%`;
  const cur = at !== null ? points[at]! : null;
  return (
    <figure className="time-series" style={{ '--ts-h': `${height}px` } as CSSProperties}>
      <div className="time-series-body">
        <div className="time-series-y" aria-hidden="true">
          {ticks.slice().reverse().map((t) => <span key={t} style={{ top: pctY(t) }}>{format(t)}</span>)}
        </div>
        <div
          className="time-series-plot"
          role="img"
          tabIndex={0}
          aria-label={`${label}. ${n} points, from ${format(points[0]!.value)} on ${points[0]!.label} to ${format(points[n - 1]!.value)} on ${points[n - 1]!.label}, highest ${format(max)}. Arrow keys read each point.`}
          aria-describedby={cur ? `${tid}-tip` : undefined}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover((h) => h ?? n - 1)}
          onBlur={() => setHover(null)}
          onKeyDown={key}
        >
          {ticks.map((t) => <span key={t} className="time-series-grid" style={{ top: pctY(t) }} aria-hidden="true" />)}
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={area} className="time-series-area" />
            <path d={line} className="time-series-line" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="time-series-end" style={{ left: pctX(n - 1), top: pctY(points[n - 1]!.value) }} aria-hidden="true" />
          {cur && at !== null && (
            <>
              <span className="time-series-cross" style={{ left: pctX(at) }} aria-hidden="true" />
              <span className="time-series-dot" style={{ left: pctX(at), top: pctY(cur.value) }} aria-hidden="true" />
              <span id={`${tid}-tip`} className="time-series-tip" role="status" data-side={at > n / 2 ? 'left' : 'right'} style={{ left: pctX(at) }}>
                <b>{format(cur.value)}</b>{unit ? ` ${unit}` : ''}<span className="chart-faint">{cur.label}</span>
              </span>
            </>
          )}
        </div>
      </div>
      <div className="time-series-x" aria-hidden="true">
        {xLabels.map((i) => <span key={i} style={{ left: pctX(i) }} data-edge={i === 0 ? 'start' : i === n - 1 ? 'end' : undefined}>{points[i]!.label}</span>)}
      </div>
      <figcaption className="time-series-foot">
        <button type="button" className="text-button" aria-expanded={table} onClick={() => setTable((t) => !t)}>{table ? 'Hide the table' : 'Show as a table'}</button>
      </figcaption>
      {table && (
        <table className="chart-table">
          <caption className="visually-hidden">{label}</caption>
          <thead><tr><th scope="col">When</th><th scope="col">{unit ?? 'Value'}</th></tr></thead>
          <tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.label}</th><td>{format(p.value)}</td></tr>)}</tbody>
        </table>
      )}
    </figure>
  );
}

/* RankedBars -------------------------------------------------------------------------------------------------------- */

export interface RankedItem { name: string; value: number; /** One faint line after the name. */ note?: string }

export interface RankedBarsProps {
  /** The list's title ("Top pages"); also its accessible name. */
  label: string;
  items: readonly RankedItem[];
  /** Rows shown; the rest fold into one "Other" row. Default 8. */
  max?: number;
  format?: (n: number) => string;
  /** Show each row's share of the whole after its value. */
  share?: boolean;
  empty?: ReactNode;
  /** Names in a monospace face (paths, hosts). */
  mono?: boolean;
}

/** The rows a ranked list shows: biggest first, past `max` folded into one Other row. */
export function rankRows(items: readonly RankedItem[], max: number): RankedItem[] {
  const sorted = items.filter((x) => x.value > 0).slice().sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  if (sorted.length <= max) return sorted;
  const rest = sorted.slice(max - 1).reduce((a, b) => a + b.value, 0);
  return [...sorted.slice(0, max - 1), { name: 'Other', value: rest, note: `${sorted.length - max + 1} more` }];
}

export function RankedBars({ label, items, max = 8, format = compactNumber, share = false, empty = 'Nothing yet.', mono = false }: RankedBarsProps) {
  const rows = rankRows(items, max);
  const top = Math.max(...rows.map((r) => r.value), 0);
  const total = items.reduce((a, b) => a + Math.max(0, b.value), 0);
  return (
    <section className="ranked-bars" aria-label={label}>
      <h4 className="ranked-bars-title">{label}</h4>
      {!rows.length ? <p className="chart-faint ranked-bars-empty">{empty}</p> : (
        <ol className="ranked-bars-list">
          {rows.map((r) => {
            const words = `${r.name}: ${format(r.value)}${share && total ? `, ${pctText(r.value / total)}` : ''}${r.note ? ` (${r.note})` : ''}`;
            return (
              <li key={r.name} className="ranked-bars-row" title={words} aria-label={words} data-other={r.name === 'Other' && r.note ? 'true' : undefined}>
                <span className={mono ? 'ranked-bars-name chart-mono' : 'ranked-bars-name'}>{r.name}{r.note ? <span className="chart-faint"> · {r.note}</span> : null}</span>
                <span className="ranked-bars-value">{format(r.value)}{share && total ? <span className="chart-faint"> {pctText(r.value / total)}</span> : null}</span>
                <span className="ranked-bars-track" aria-hidden="true"><span className="ranked-bars-fill" style={{ width: `${top > 0 ? Math.max(1, (r.value / top) * 100) : 0}%` }} /></span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ShareBar ---------------------------------------------------------------------------------------------------------- */

export interface SharePart {
  name: string;
  value: number;
  /** A status colour for this part instead of the next categorical one (2xx good, 5xx critical). Its name still says it. */
  status?: 'good' | 'warning' | 'serious' | 'critical' | 'neutral';
}

export interface ShareBarProps {
  label: string;
  parts: readonly SharePart[];
  format?: (n: number) => string;
}

export function ShareBar({ label, parts, format = compactNumber }: ShareBarProps) {
  const s = shares(parts.map((p) => p.value));
  const words = parts.map((p, i) => `${p.name} ${format(p.value)} (${pctText(s[i]!)})`).join(', ');
  const total = parts.reduce((a, b) => a + Math.max(0, b.value), 0);
  return (
    <section className="share-bar" aria-label={label}>
      <h4 className="ranked-bars-title">{label}</h4>
      {total <= 0 ? <p className="chart-faint ranked-bars-empty">Nothing yet.</p> : (
        <>
          <div className="share-bar-track" role="img" aria-label={`${label}: ${words}`}>
            {parts.map((p, i) => (s[i]! > 0 ? <span key={p.name} className="share-bar-part" data-slot={(i % 5) + 1} data-status={p.status} style={{ flexGrow: s[i] }} title={`${p.name}: ${format(p.value)} (${pctText(s[i]!)})`} /> : null))}
          </div>
          <ul className="share-bar-legend">
            {parts.map((p, i) => (
              <li key={p.name}><span className="share-bar-key" data-slot={(i % 5) + 1} data-status={p.status} aria-hidden="true" />{p.name} <b>{format(p.value)}</b> <span className="chart-faint">{pctText(s[i]!)}</span></li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
