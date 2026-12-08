// OnAirDot and StationCard are new in maia-ui (not in merope), on the .status-pill dot and the glass card tokens of
// merope src/styles/base.css @ snapshot/flow-engine (df1621e).
//
// Made for ozo fm's stations (6 Dec 2026): channels you tune to, each always playing.
// - OnAirDot: a small light with words. "live" (a broadcast on air: red, slow pulse), "synced" (made in the browser on a
//   shared clock: the live green, slow pulse), "off" (grey, still). Still under Reduce Motion and Performance mode.
//   Named for screen readers (role img with its label); the words can show beside it too.
// - StationCard: one station in a list. Its dot, title, what it plays, what is on now, an optional loop progress bar
//   and a Tune in button (a link with href, a button with onTune). The current station says so (aria-current) and
//   its button reads "Listening". The whole card is an article named by its title.
// - StationTile and StationGrid (7 Dec 2026, ozo fm's stations home): a square-ish tile that is one tap target (a link
//   or a button) with a glyph, the name, a line, what is on now and the on-air dot, named for screen readers in one
//   sentence; and the grid they sit in (2 columns, 3 when the grid is 640 px wide, 4 from 960 px). The app passes the glyph
//   (a GlyphMark) and its colours (--station-accent, --station-accent-2); maia-ui carries none.
// - StationGlyph, GLYPH_STYLES, savedGlyphStyle, saveGlyphStyle, pixelParts (8 Dec 2026, from ozo fm's glyphs.ts and
//   StationList.tsx, shared with Starfield): a station's glyph in one of three styles, A "Line" (GlyphMark look line,
//   the default), B "Pixel" (a 12 by 12 grid in two tones, look duo) and C "Reel" (the line glyph in a tape-reel window
//   that turns while the station plays, look hub). The app passes each station's line parts, pixel rows and tones;
//   the listener's style is kept in this browser under the app's own key.
import { Children, useId, type CSSProperties, type ReactNode } from 'react';
import { LinkButton, PillButton } from './Buttons';
import { Progress } from './Forms';
import { GlyphMark, type GlyphLook, type GlyphPart } from './Glyph';

export type OnAirState = 'live' | 'synced' | 'off';

/** The words for each state, when no label is given. */
export const ON_AIR_WORDS: Record<OnAirState, string> = { live: 'On air', synced: 'Playing now', off: 'Off air' };

export interface OnAirDotProps {
  state: OnAirState;
  /** What a screen reader hears, and the text shown with `showLabel`. Defaults to ON_AIR_WORDS. */
  label?: string;
  /** Show the words beside the dot. Default false (the dot alone, still named). */
  showLabel?: boolean;
  className?: string;
}

export function OnAirDot({ state, label, showLabel = false, className }: OnAirDotProps) {
  const words = label ?? ON_AIR_WORDS[state];
  return (
    <span className={className ? `on-air ${className}` : 'on-air'} data-state={state} role="img" aria-label={words}>
      <span className="on-air-dot" aria-hidden="true" />
      {showLabel ? <span className="on-air-words" aria-hidden="true">{words}</span> : null}
    </span>
  );
}

export interface StationCardProps {
  title: string;
  /** What the station plays, in a few words. */
  line?: ReactNode;
  state: OnAirState;
  /** The dot's words (default from the state). */
  stateLabel?: string;
  /** What is on now (a now-playing line). */
  now?: ReactNode;
  /** How far round its loop (0..1); omit for no bar. */
  progress?: number;
  /** The progress bar's words for screen readers ("stop 2 of 4, 3:10 of 12:40"). */
  progressText?: string;
  /** Tune in by link (a station page) ... */
  href?: string;
  /** ... or by a callback (a picker). */
  onTune?: () => void;
  /** The button's words. Default "Tune in". */
  tuneLabel?: string;
  /** This is the station playing here: the card is marked and its button reads "Listening". */
  current?: boolean;
  className?: string;
}

export function StationCard({ title, line, state, stateLabel, now, progress, progressText, href, onTune, tuneLabel = 'Tune in', current = false, className }: StationCardProps) {
  const id = useId();
  const cls = ['station-card', current ? 'is-current' : '', className ?? ''].filter(Boolean).join(' ');
  const words = current ? 'Listening' : tuneLabel;
  const aria = current ? `Listening to ${title}` : `${tuneLabel}: ${title}`;
  return (
    <article className={cls} data-state={state} aria-labelledby={id} aria-current={current ? 'true' : undefined}>
      <div className="station-card-head">
        <OnAirDot state={state} label={stateLabel} showLabel />
        <h3 id={id} className="station-card-title">{title}</h3>
      </div>
      {line ? <p className="station-card-line">{line}</p> : null}
      {now ? <p className="station-card-now">{now}</p> : null}
      {progress !== undefined ? <Progress label={`${title}: loop`} value={progress} display={progressText} bare glow={false} effects={false} tone="live" /> : null}
      <div className="station-card-act">
        {href !== undefined
          ? <LinkButton href={href} variant="pill" size="sm" aria-label={aria}>{words}</LinkButton>
          : <PillButton size="sm" pressed={current} onClick={onTune} aria-label={aria}>{words}</PillButton>}
      </div>
    </article>
  );
}

export interface StationTileProps {
  title: string;
  /** The station's glyph (e.g. a GlyphMark), drawn in --station-accent. Decorative: the tile is named in words. */
  glyph?: ReactNode;
  /** What the station plays, in a few words. */
  line?: string;
  state: OnAirState;
  /** The dot's words (default from the state). */
  stateLabel?: string;
  /** What is on now, in words (also read out). */
  now?: string;
  /** Tune in by link ... */
  href?: string;
  /** ... or by a callback. */
  onTune?: () => void;
  /** The action's words. Default "Tune in". */
  tuneLabel?: string;
  /** The station playing here: marked (aria-current) and its action reads "Listening". */
  current?: boolean;
  className?: string;
  /** The app's colours: --station-accent (glyph and edge) and --station-accent-2. */
  style?: CSSProperties;
}

/** The tile's name for screen readers: "Tune in: Deep and dubby. Playing now: Dub techno, bar 12 of 48." Pure. */
export function stationTileLabel(p: Pick<StationTileProps, 'title' | 'state' | 'stateLabel' | 'now' | 'tuneLabel' | 'current'>): string {
  const head = p.current ? `Listening to ${p.title}` : `${p.tuneLabel ?? 'Tune in'}: ${p.title}`;
  const air = p.stateLabel ?? ON_AIR_WORDS[p.state];
  return `${head}. ${air}${p.now ? `: ${p.now}` : ''}.`;
}

export function StationTile({ title, glyph, line, state, stateLabel, now, href, onTune, tuneLabel = 'Tune in', current = false, className, style }: StationTileProps) {
  const cls = ['station-tile', current ? 'is-current' : '', className ?? ''].filter(Boolean).join(' ');
  const label = stationTileLabel({ title, state, stateLabel, now, tuneLabel, current });
  const inner = (
    <>
      <span className="station-tile-top" aria-hidden="true">
        {glyph ? <span className="station-tile-glyph">{glyph}</span> : null}
        <OnAirDot state={state} label={stateLabel} />
      </span>
      <span className="station-tile-name" aria-hidden="true">{title}</span>
      {line ? <span className="station-tile-line" aria-hidden="true">{line}</span> : null}
      {now ? <span className="station-tile-now" aria-hidden="true">{now}</span> : null}
      <span className="station-tile-act" aria-hidden="true">{current ? 'Listening' : tuneLabel}</span>
    </>
  );
  return href !== undefined
    ? <a className={cls} data-state={state} href={href} aria-label={label} aria-current={current ? 'page' : undefined} style={style}>{inner}</a>
    : <button type="button" className={cls} data-state={state} onClick={onTune} aria-label={label} aria-pressed={current} style={style}>{inner}</button>;
}

export interface StationGridProps {
  /** The list's name for screen readers. */
  label: string;
  /** StationTiles: each becomes a list item. */
  children: ReactNode;
  className?: string;
}

/** The tiles in a list: 2 columns, 3 when the grid is 640 px wide, 4 from 960 px (container queries, so a grid in a
 *  dialog or a narrow column counts its own width, not the window's). */
export function StationGrid({ label, children, className }: StationGridProps) {
  return (
    <div className="station-grid-box">
      <ul className={className ? `station-grid ${className}` : 'station-grid'} aria-label={label}>
        {Children.toArray(children).map((c, i) => <li key={(c as { key?: string }).key ?? i}>{c}</li>)}
      </ul>
    </div>
  );
}

/* Station glyphs ------------------------------------------------------------ */

export type GlyphStyle = 'A' | 'B' | 'C';
export interface GlyphStyleDef { id: GlyphStyle; name: string; note: string; look: GlyphLook }
/** The styles, the default first. */
export const GLYPH_STYLES: readonly GlyphStyleDef[] = [
  { id: 'A', name: 'Line', note: 'One-line monoline glyphs', look: 'line' },
  { id: 'B', name: 'Pixel', note: '8-bit pixel glyphs in two tones', look: 'duo' },
  { id: 'C', name: 'Reel', note: 'The line glyph in a tape-reel window', look: 'hub' },
];
export const DEFAULT_GLYPH_STYLE: GlyphStyle = 'A';

/** A pixel grid ("#" the main tone, "+" the second, "." empty) as GlyphMark parts on a 48 grid. Pure. */
export function pixelParts(rows: readonly string[]): GlyphPart[] {
  const n = Math.max(rows.length, ...rows.map((r) => r.length)), u = 48 / n;
  const out: GlyphPart[] = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '#' || c === '+') out.push({ el: 'rect', a: { x: x * u, y: y * u, width: u + 0.05, height: u + 0.05 }, fill: true, ...(c === '+' ? { dim: 0.6 } : {}) });
  }));
  return out;
}

/** A station's glyph, ready to draw. */
export interface StationGlyphData { parts: GlyphPart[]; look: GlyphLook; tint: string; ink: string; grid: number }

/** A station's glyph in a style, from its line parts (48 grid), its pixel rows and its two tones. Pure. */
export function stationGlyphData(line: GlyphPart[], pixel: readonly string[], style: GlyphStyle, tones: { tint: string; ink: string }): StationGlyphData {
  const look = GLYPH_STYLES.find((s) => s.id === style)?.look ?? 'line';
  return { parts: style === 'B' ? pixelParts(pixel) : line, look, grid: 48, ...tones };
}

/** The listener's style, kept under `key` in this browser; unknown, missing or blocked: the default. */
export function savedGlyphStyle(key: string): GlyphStyle {
  try { const v = localStorage.getItem(key); return GLYPH_STYLES.some((s) => s.id === v) ? (v as GlyphStyle) : DEFAULT_GLYPH_STYLE; } catch { return DEFAULT_GLYPH_STYLE; }
}
export function saveGlyphStyle(key: string, s: GlyphStyle): void { try { localStorage.setItem(key, s); } catch { /* storage blocked */ } }

export interface StationGlyphProps {
  glyph: StationGlyphData | null;
  /** CSS px. Default 30. */
  size?: number;
  /** The reel turns (this station is playing here). */
  playing?: boolean;
  label?: string;
}

/** A station's glyph (nothing for a station with none). Pixel glyphs keep every cell at any size. */
export function StationGlyph({ glyph, size = 30, playing = false, label }: StationGlyphProps) {
  if (!glyph) return null;
  return <GlyphMark parts={glyph.parts} look={glyph.look} tint={glyph.tint} ink={glyph.ink} grid={glyph.grid} size={size} spin={playing}
    detail={glyph.look === 'duo' ? true : undefined} label={label} />;
}
